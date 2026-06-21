// ---------------------------------------------------------------------------
// simple-prep - full deployment (Infrastructure as Code)
//
// Provisions the complete backend platform:
//   - Log Analytics + Application Insights (telemetry)
//   - Key Vault (RBAC) + app secrets
//   - Azure Container Registry
//   - PostgreSQL Flexible Server (+ db, firewall, pgvector allow-list)
//   - Container Apps Environment + the SimplePrep.Api Container App
//   - Cart-handoff Azure Function (Flex Consumption) + its storage
//   - User-assigned identity for the API (ACR pull + KV secrets) and role
//     assignments for both the API and the Function.
//
// Design notes:
//   - The live dev environment was built by hand using a system-assigned
//     identity for the API and ACR admin credentials for image pull. This
//     template encodes the *canonical* shape using a user-assigned identity
//     (no admin creds, no chicken-and-egg on role propagation). Deploy it into
//     a FRESH resource group to avoid colliding with the hand-built resources.
//   - Secrets are never hard-coded. Postgres admin password and the cart-handoff
//     function key are passed as secure parameters at deploy time and written
//     into Key Vault by ARM (control-plane), so the deployer only needs
//     Contributor - not Key Vault data-plane access.
//   - The Instacart proxy secrets the Function references must be added to Key
//     Vault out-of-band (they are provider secrets, not created here).
// ---------------------------------------------------------------------------

targetScope = 'resourceGroup'

// ----------------------------- Parameters ----------------------------------

@description('Azure region for all resources.')
param location string = resourceGroup().location

@description('Prefix used to name resources, e.g. "simpleprep-dev".')
@minLength(3)
@maxLength(17)
param namePrefix string = 'simpleprep-dev'

@description('PostgreSQL administrator login.')
param pgAdminUser string = 'simpleprep'

@description('PostgreSQL administrator password.')
@secure()
param pgAdminPassword string

@description('Application database name.')
param databaseName string = 'simpleprep'

@description('PostgreSQL major version. Local dev uses 16; the live dev server is 18.')
@allowed([ '14', '15', '16', '17', '18' ])
param postgresVersion string = '16'

@description('Optional dev machine IP to allow through the Postgres firewall (for EF migrations). Leave empty to skip.')
param devClientIp string = ''

@description('Entra (CIAM) tenant id the API validates tokens against.')
param azureAdTenantId string

@description('Server app registration client id (token audience).')
param azureAdClientId string

@description('Allowed browser origin for CORS and cart-handoff linkbacks, e.g. https://app.example.com')
param frontendOrigin string = 'http://localhost:5173'

@description('Full URL of the cart-handoff Function endpoint (without the ?code= key).')
param cartHandoffFunctionUrl string

@description('Cart-handoff Function host key (sent via x-functions-key). Stored in Key Vault.')
@secure()
param cartHandoffFunctionKey string

@description('Fully-qualified API container image, e.g. <acr>.azurecr.io/simpleprep-api:v1')
param containerImage string

@description('Function runtime stack for the cart-handoff Flex Consumption app.')
param functionRuntimeName string = 'dotnet-isolated'

@description('Function runtime version.')
param functionRuntimeVersion string = '8.0'

// ----------------------------- Variables -----------------------------------

var lawName = '${namePrefix}-law'
var appiName = '${namePrefix}-appi'
var kvName = '${namePrefix}-kv'
var acrName = toLower(replace('${namePrefix}acr', '-', ''))
var pgName = '${namePrefix}-psql'
var caeName = '${namePrefix}-cae'
var apiName = '${namePrefix}-api'
var apiIdentityName = '${namePrefix}-api-id'
var funcName = '${namePrefix}-funcapp'
var funcPlanName = '${namePrefix}-funcplan'
var funcStgName = toLower(replace('${namePrefix}funcstg', '-', ''))

// Built-in role definition ids
var roleKeyVaultSecretsUser = '4633458b-17de-408a-b874-0445c86b69e6'
var roleAcrPull = '7f951dda-4ed3-4680-a7ca-43fe172d538d'
var roleStorageBlobDataOwner = 'b7e6dc6d-f1e8-4753-8033-0f276bb0955b'

var pgFqdn = '${pgName}.postgres.database.azure.com'
var pgConnectionString = 'Host=${pgFqdn};Database=${databaseName};Username=${pgAdminUser};Password=${pgAdminPassword};SSL Mode=Require'

// ------------------------- Observability -----------------------------------

resource law 'Microsoft.OperationalInsights/workspaces@2023-09-01' = {
  name: lawName
  location: location
  properties: {
    sku: { name: 'PerGB2018' }
    retentionInDays: 30
  }
}

resource appInsights 'Microsoft.Insights/components@2020-02-02' = {
  name: appiName
  location: location
  kind: 'web'
  properties: {
    Application_Type: 'web'
    WorkspaceResourceId: law.id
  }
}

// ----------------------------- Key Vault -----------------------------------

resource kv 'Microsoft.KeyVault/vaults@2023-07-01' = {
  name: kvName
  location: location
  properties: {
    tenantId: subscription().tenantId
    sku: { family: 'A', name: 'standard' }
    enableRbacAuthorization: true
    enableSoftDelete: true
  }
}

// Connection string + cart-handoff key created via ARM (no data-plane needed).
resource pgConnSecret 'Microsoft.KeyVault/vaults/secrets@2023-07-01' = {
  parent: kv
  name: 'PostgresConnectionString'
  properties: {
    value: pgConnectionString
  }
}

resource cartHandoffKeySecret 'Microsoft.KeyVault/vaults/secrets@2023-07-01' = {
  parent: kv
  name: 'CartHandoffFunctionKey'
  properties: {
    value: cartHandoffFunctionKey
  }
}

// --------------------------- Container Registry ----------------------------

resource acr 'Microsoft.ContainerRegistry/registries@2023-07-01' = {
  name: acrName
  location: location
  sku: { name: 'Basic' }
  properties: {
    adminUserEnabled: false
  }
}

// ----------------------------- PostgreSQL ----------------------------------

resource postgres 'Microsoft.DBforPostgreSQL/flexibleServers@2024-08-01' = {
  name: pgName
  location: location
  sku: {
    name: 'Standard_B1ms'
    tier: 'Burstable'
  }
  properties: {
    version: postgresVersion
    administratorLogin: pgAdminUser
    administratorLoginPassword: pgAdminPassword
    storage: { storageSizeGB: 32 }
    backup: { backupRetentionDays: 7, geoRedundantBackup: 'Disabled' }
    highAvailability: { mode: 'Disabled' }
    authConfig: {
      activeDirectoryAuth: 'Enabled'
      passwordAuth: 'Enabled'
      tenantId: subscription().tenantId
    }
  }
}

resource database 'Microsoft.DBforPostgreSQL/flexibleServers/databases@2024-08-01' = {
  parent: postgres
  name: databaseName
  properties: {
    charset: 'UTF8'
    collation: 'en_US.utf8'
  }
}

// Allow other Azure services (incl. Container Apps) to reach the server.
resource pgFwAzure 'Microsoft.DBforPostgreSQL/flexibleServers/firewallRules@2024-08-01' = {
  parent: postgres
  name: 'AllowAzureServices'
  properties: {
    startIpAddress: '0.0.0.0'
    endIpAddress: '0.0.0.0'
  }
}

// Optional: allow a dev machine for EF migrations.
resource pgFwDev 'Microsoft.DBforPostgreSQL/flexibleServers/firewallRules@2024-08-01' = if (!empty(devClientIp)) {
  parent: postgres
  name: 'AllowDevMachine'
  properties: {
    startIpAddress: devClientIp
    endIpAddress: devClientIp
  }
}

// Allow-list the pgvector extension (must precede CREATE EXTENSION vector).
resource pgExtensions 'Microsoft.DBforPostgreSQL/flexibleServers/configurations@2024-08-01' = {
  parent: postgres
  name: 'azure.extensions'
  properties: {
    value: 'VECTOR'
    source: 'user-override'
  }
}

// ------------------- API identity + role assignments -----------------------

resource apiIdentity 'Microsoft.ManagedIdentity/userAssignedIdentities@2023-01-31' = {
  name: apiIdentityName
  location: location
}

resource apiAcrPull 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  name: guid(acr.id, apiIdentity.id, roleAcrPull)
  scope: acr
  properties: {
    roleDefinitionId: subscriptionResourceId('Microsoft.Authorization/roleDefinitions', roleAcrPull)
    principalId: apiIdentity.properties.principalId
    principalType: 'ServicePrincipal'
  }
}

resource apiKvSecretsUser 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  name: guid(kv.id, apiIdentity.id, roleKeyVaultSecretsUser)
  scope: kv
  properties: {
    roleDefinitionId: subscriptionResourceId('Microsoft.Authorization/roleDefinitions', roleKeyVaultSecretsUser)
    principalId: apiIdentity.properties.principalId
    principalType: 'ServicePrincipal'
  }
}

// ----------------------- Container Apps Environment ------------------------

resource cae 'Microsoft.App/managedEnvironments@2024-03-01' = {
  name: caeName
  location: location
  properties: {
    appLogsConfiguration: {
      destination: 'log-analytics'
      logAnalyticsConfiguration: {
        customerId: law.properties.customerId
        sharedKey: law.listKeys().primarySharedKey
      }
    }
  }
}

// ----------------------------- API Container App ---------------------------

resource api 'Microsoft.App/containerApps@2024-03-01' = {
  name: apiName
  location: location
  identity: {
    type: 'UserAssigned'
    userAssignedIdentities: {
      '${apiIdentity.id}': {}
    }
  }
  properties: {
    managedEnvironmentId: cae.id
    configuration: {
      activeRevisionsMode: 'Single'
      ingress: {
        external: true
        targetPort: 8080
        transport: 'auto'
        allowInsecure: false
      }
      registries: [
        {
          server: acr.properties.loginServer
          identity: apiIdentity.id
        }
      ]
      secrets: [
        {
          name: 'pg-conn'
          keyVaultUrl: '${kv.properties.vaultUri}secrets/PostgresConnectionString'
          identity: apiIdentity.id
        }
        {
          name: 'carthandoff-key'
          keyVaultUrl: '${kv.properties.vaultUri}secrets/CartHandoffFunctionKey'
          identity: apiIdentity.id
        }
      ]
    }
    template: {
      containers: [
        {
          name: 'api'
          image: containerImage
          resources: {
            cpu: json('0.5')
            memory: '1Gi'
          }
          env: [
            { name: 'ASPNETCORE_ENVIRONMENT', value: 'Production' }
            { name: 'AzureAd__TenantId', value: azureAdTenantId }
            { name: 'AzureAd__ClientId', value: azureAdClientId }
            { name: 'Cors__AllowedOrigins__0', value: frontendOrigin }
            { name: 'CartHandoff__FunctionUrl', value: cartHandoffFunctionUrl }
            { name: 'CartHandoff__LinkbackBaseUrl', value: frontendOrigin }
            { name: 'CartHandoff__FunctionKey', secretRef: 'carthandoff-key' }
            { name: 'ConnectionStrings__Default', secretRef: 'pg-conn' }
            { name: 'APPLICATIONINSIGHTS_CONNECTION_STRING', value: appInsights.properties.ConnectionString }
          ]
        }
      ]
      scale: {
        minReplicas: 1
        maxReplicas: 1
      }
    }
  }
  dependsOn: [
    apiAcrPull
    apiKvSecretsUser
    pgConnSecret
    cartHandoffKeySecret
  ]
}

// ------------------- Cart-handoff Function (Flex Consumption) ---------------

resource funcStorage 'Microsoft.Storage/storageAccounts@2023-05-01' = {
  name: funcStgName
  location: location
  sku: { name: 'Standard_LRS' }
  kind: 'StorageV2'
  properties: {
    allowBlobPublicAccess: false
    minimumTlsVersion: 'TLS1_2'
  }
}

resource funcDeployContainer 'Microsoft.Storage/storageAccounts/blobServices/containers@2023-05-01' = {
  name: '${funcStorage.name}/default/deployments'
}

resource funcPlan 'Microsoft.Web/serverfarms@2023-12-01' = {
  name: funcPlanName
  location: location
  sku: {
    tier: 'FlexConsumption'
    name: 'FC1'
  }
  kind: 'functionapp'
  properties: {
    reserved: true
  }
}

resource funcApp 'Microsoft.Web/sites@2023-12-01' = {
  name: funcName
  location: location
  kind: 'functionapp,linux'
  identity: {
    type: 'SystemAssigned'
  }
  properties: {
    serverFarmId: funcPlan.id
    httpsOnly: true
    functionAppConfig: {
      deployment: {
        storage: {
          type: 'blobContainer'
          value: '${funcStorage.properties.primaryEndpoints.blob}deployments'
          authentication: {
            type: 'SystemAssignedIdentity'
          }
        }
      }
      scaleAndConcurrency: {
        maximumInstanceCount: 40
        instanceMemoryMB: 2048
      }
      runtime: {
        name: functionRuntimeName
        version: functionRuntimeVersion
      }
    }
    siteConfig: {
      appSettings: [
        { name: 'AzureWebJobsStorage__accountName', value: funcStorage.name }
        { name: 'APPLICATIONINSIGHTS_CONNECTION_STRING', value: appInsights.properties.ConnectionString }
        // Provider secrets resolved from Key Vault via the Function's managed identity.
        { name: 'InstacartProxySecret', value: '@Microsoft.KeyVault(VaultName=${kv.name};SecretName=InstacartProxySecret)' }
        { name: 'InstacartProxyUrl', value: '@Microsoft.KeyVault(VaultName=${kv.name};SecretName=InstacartProxyUrl)' }
      ]
    }
  }
}

// Function identity -> read KV secrets
resource funcKvSecretsUser 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  name: guid(kv.id, funcApp.id, roleKeyVaultSecretsUser)
  scope: kv
  properties: {
    roleDefinitionId: subscriptionResourceId('Microsoft.Authorization/roleDefinitions', roleKeyVaultSecretsUser)
    principalId: funcApp.identity.principalId
    principalType: 'ServicePrincipal'
  }
}

// Function identity -> deployment storage (identity-based, no storage keys)
resource funcStorageBlobOwner 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  name: guid(funcStorage.id, funcApp.id, roleStorageBlobDataOwner)
  scope: funcStorage
  properties: {
    roleDefinitionId: subscriptionResourceId('Microsoft.Authorization/roleDefinitions', roleStorageBlobDataOwner)
    principalId: funcApp.identity.principalId
    principalType: 'ServicePrincipal'
  }
}

// ------------------------------- Outputs -----------------------------------

output apiFqdn string = api.properties.configuration.ingress.fqdn
output apiUrl string = 'https://${api.properties.configuration.ingress.fqdn}'
output acrLoginServer string = acr.properties.loginServer
output postgresFqdn string = postgres.properties.fullyQualifiedDomainName
output keyVaultUri string = kv.properties.vaultUri
output functionHostName string = funcApp.properties.defaultHostName
output apiIdentityPrincipalId string = apiIdentity.properties.principalId
