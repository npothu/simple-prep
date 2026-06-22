// ---------------------------------------------------------------------------
// Module: function-app
// Cart-handoff Azure Function (Flex Consumption) with identity-based deployment
// storage. Provider secrets are resolved from Key Vault via the Function's
// system-assigned identity. RBAC (KV Secrets User, Storage Blob Data Owner for
// the deployment container) is created here for the Function principal.
// ---------------------------------------------------------------------------

@description('Azure region.')
param location string

@description('Function App name.')
param functionAppName string

@description('App Service (Flex Consumption) plan name.')
param planName string

@description('Storage account name for the Function (deployment + runtime).')
param storageAccountName string

@description('Existing Application Insights name.')
param appInsightsName string

@description('Existing Key Vault name (for secret references + Secrets User role).')
param keyVaultName string

@description('Function runtime stack.')
param runtimeName string = 'dotnet-isolated'

@description('Function runtime version.')
param runtimeVersion string = '8.0'

@description('Max Flex Consumption instances.')
param maximumInstanceCount int = 40

@description('Per-instance memory (MB).')
param instanceMemoryMB int = 2048

var roleKeyVaultSecretsUser = '4633458b-17de-408a-b874-0445c86b69e6'
var roleStorageBlobDataOwner = 'b7e6dc6d-f1e8-4753-8033-0f276bb0955b'

resource appInsights 'Microsoft.Insights/components@2020-02-02' existing = {
  name: appInsightsName
}

resource kv 'Microsoft.KeyVault/vaults@2023-07-01' existing = {
  name: keyVaultName
}

resource storage 'Microsoft.Storage/storageAccounts@2023-05-01' = {
  name: storageAccountName
  location: location
  sku: { name: 'Standard_LRS' }
  kind: 'StorageV2'
  properties: {
    allowBlobPublicAccess: false
    minimumTlsVersion: 'TLS1_2'
  }
}

resource deployContainer 'Microsoft.Storage/storageAccounts/blobServices/containers@2023-05-01' = {
  name: '${storage.name}/default/deployments'
}

resource plan 'Microsoft.Web/serverfarms@2023-12-01' = {
  name: planName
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
  name: functionAppName
  location: location
  kind: 'functionapp,linux'
  identity: {
    type: 'SystemAssigned'
  }
  properties: {
    serverFarmId: plan.id
    httpsOnly: true
    functionAppConfig: {
      deployment: {
        storage: {
          type: 'blobContainer'
          value: '${storage.properties.primaryEndpoints.blob}deployments'
          authentication: {
            type: 'SystemAssignedIdentity'
          }
        }
      }
      scaleAndConcurrency: {
        maximumInstanceCount: maximumInstanceCount
        instanceMemoryMB: instanceMemoryMB
      }
      runtime: {
        name: runtimeName
        version: runtimeVersion
      }
    }
    siteConfig: {
      appSettings: [
        { name: 'AzureWebJobsStorage__accountName', value: storage.name }
        { name: 'APPLICATIONINSIGHTS_CONNECTION_STRING', value: appInsights.properties.ConnectionString }
        // Resolved from Key Vault via the Function's managed identity.
        { name: 'InstacartProxySecret', value: '@Microsoft.KeyVault(VaultName=${keyVaultName};SecretName=InstacartProxySecret)' }
        { name: 'InstacartProxyUrl', value: '@Microsoft.KeyVault(VaultName=${keyVaultName};SecretName=InstacartProxyUrl)' }
      ]
    }
  }
}

resource funcKvSecretsUser 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  name: guid(kv.id, funcApp.id, roleKeyVaultSecretsUser)
  scope: kv
  properties: {
    roleDefinitionId: subscriptionResourceId('Microsoft.Authorization/roleDefinitions', roleKeyVaultSecretsUser)
    principalId: funcApp.identity.principalId
    principalType: 'ServicePrincipal'
  }
}

resource funcStorageBlobOwner 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  name: guid(storage.id, funcApp.id, roleStorageBlobDataOwner)
  scope: storage
  properties: {
    roleDefinitionId: subscriptionResourceId('Microsoft.Authorization/roleDefinitions', roleStorageBlobDataOwner)
    principalId: funcApp.identity.principalId
    principalType: 'ServicePrincipal'
  }
}

output functionAppName string = funcApp.name
output defaultHostName string = funcApp.properties.defaultHostName
output principalId string = funcApp.identity.principalId
