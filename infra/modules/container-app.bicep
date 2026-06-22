// ---------------------------------------------------------------------------
// Module: container-app
// Container Apps Environment + the SimplePrep.Api Container App, plus the role
// assignments the API identity needs (AcrPull on the registry, Key Vault
// Secrets User on the vault). RBAC lives here, with the API depending on it, so
// the first revision can pull the image and read secrets.
// ---------------------------------------------------------------------------

@description('Azure region.')
param location string

@description('Container Apps managed environment name.')
param environmentName string

@description('Container App name.')
param appName string

@description('Existing Log Analytics workspace name (for env logging).')
param logAnalyticsName string

@description('Existing Application Insights name (for the connection string).')
param appInsightsName string

@description('Existing ACR name (AcrPull role scope).')
param registryName string

@description('ACR login server, e.g. myacr.azurecr.io.')
param registryLoginServer string

@description('Existing Key Vault name (Secrets User role scope).')
param keyVaultName string

@description('Key Vault URI (for secret references), e.g. https://vault.vault.azure.net/')
param keyVaultUri string

@description('User-assigned identity resource id.')
param identityId string

@description('User-assigned identity principal id (for role assignments).')
param identityPrincipalId string

@description('Fully-qualified container image.')
param containerImage string

@description('Entra tenant id the API validates tokens against.')
param azureAdTenantId string

@description('Server app registration client id (token audience).')
param azureAdClientId string

@description('Allowed browser origins for CORS.')
param allowedOrigins array

@description('Base URL used to build cart-handoff linkbacks.')
param linkbackBaseUrl string

@description('Cart-handoff Function endpoint URL (without the ?code= key).')
param cartHandoffFunctionUrl string

param cpu string = '0.5'
param memory string = '1Gi'

var roleKeyVaultSecretsUser = '4633458b-17de-408a-b874-0445c86b69e6'
var roleAcrPull = '7f951dda-4ed3-4680-a7ca-43fe172d538d'

resource law 'Microsoft.OperationalInsights/workspaces@2023-09-01' existing = {
  name: logAnalyticsName
}

resource appInsights 'Microsoft.Insights/components@2020-02-02' existing = {
  name: appInsightsName
}

resource acr 'Microsoft.ContainerRegistry/registries@2023-07-01' existing = {
  name: registryName
}

resource kv 'Microsoft.KeyVault/vaults@2023-07-01' existing = {
  name: keyVaultName
}

resource acrPull 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  name: guid(acr.id, identityPrincipalId, roleAcrPull)
  scope: acr
  properties: {
    roleDefinitionId: subscriptionResourceId('Microsoft.Authorization/roleDefinitions', roleAcrPull)
    principalId: identityPrincipalId
    principalType: 'ServicePrincipal'
  }
}

resource kvSecretsUser 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  name: guid(kv.id, identityPrincipalId, roleKeyVaultSecretsUser)
  scope: kv
  properties: {
    roleDefinitionId: subscriptionResourceId('Microsoft.Authorization/roleDefinitions', roleKeyVaultSecretsUser)
    principalId: identityPrincipalId
    principalType: 'ServicePrincipal'
  }
}

resource cae 'Microsoft.App/managedEnvironments@2024-03-01' = {
  name: environmentName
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

// Static (non-CORS) environment variables, then the CORS origins expanded to
// the indexed Cors__AllowedOrigins__N keys the API's configuration binder reads.
var baseEnv = [
  { name: 'ASPNETCORE_ENVIRONMENT', value: 'Production' }
  { name: 'AzureAd__TenantId', value: azureAdTenantId }
  { name: 'AzureAd__ClientId', value: azureAdClientId }
  { name: 'CartHandoff__FunctionUrl', value: cartHandoffFunctionUrl }
  { name: 'CartHandoff__LinkbackBaseUrl', value: linkbackBaseUrl }
  { name: 'CartHandoff__FunctionKey', secretRef: 'carthandoff-key' }
  { name: 'ConnectionStrings__Default', secretRef: 'pg-conn' }
  { name: 'APPLICATIONINSIGHTS_CONNECTION_STRING', value: appInsights.properties.ConnectionString }
]
var corsEnv = [for (origin, i) in allowedOrigins: {
  name: 'Cors__AllowedOrigins__${i}'
  value: origin
}]

resource api 'Microsoft.App/containerApps@2024-03-01' = {
  name: appName
  location: location
  identity: {
    type: 'UserAssigned'
    userAssignedIdentities: {
      '${identityId}': {}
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
          server: registryLoginServer
          identity: identityId
        }
      ]
      secrets: [
        {
          name: 'pg-conn'
          keyVaultUrl: '${keyVaultUri}secrets/PostgresConnectionString'
          identity: identityId
        }
        {
          name: 'carthandoff-key'
          keyVaultUrl: '${keyVaultUri}secrets/CartHandoffFunctionKey'
          identity: identityId
        }
      ]
    }
    template: {
      containers: [
        {
          name: 'api'
          image: containerImage
          resources: {
            cpu: json(cpu)
            memory: memory
          }
          env: concat(baseEnv, corsEnv)
        }
      ]
      scale: {
        minReplicas: 1
        maxReplicas: 1
      }
    }
  }
  dependsOn: [
    acrPull
    kvSecretsUser
  ]
}

output appName string = api.name
output fqdn string = api.properties.configuration.ingress.fqdn
output url string = 'https://${api.properties.configuration.ingress.fqdn}'
