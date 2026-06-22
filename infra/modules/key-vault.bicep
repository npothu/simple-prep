// ---------------------------------------------------------------------------
// Module: key-vault
// RBAC-enabled Key Vault plus the app secrets. Secret values arrive as secure
// parameters and are written by ARM (control-plane), so the deployer needs no
// data-plane access. Instacart provider secrets are optional: created only when
// supplied, otherwise added out-of-band later.
// ---------------------------------------------------------------------------

@description('Azure region.')
param location string

@description('Key Vault name (globally unique within the tenant).')
param keyVaultName string

@description('Tenant id that owns the vault (data-plane auth issuer).')
param tenantId string

@description('PostgreSQL connection string secret value.')
@secure()
param postgresConnectionString string

@description('Cart-handoff Function host key secret value.')
@secure()
param cartHandoffFunctionKey string

@description('Optional Instacart proxy shared secret. Leave empty to add later.')
@secure()
param instacartProxySecret string = ''

@description('Optional Instacart proxy URL. Leave empty to add later.')
@secure()
param instacartProxyUrl string = ''

resource kv 'Microsoft.KeyVault/vaults@2023-07-01' = {
  name: keyVaultName
  location: location
  properties: {
    tenantId: tenantId
    sku: { family: 'A', name: 'standard' }
    enableRbacAuthorization: true
    enableSoftDelete: true
  }
}

resource pgConnSecret 'Microsoft.KeyVault/vaults/secrets@2023-07-01' = {
  parent: kv
  name: 'PostgresConnectionString'
  properties: {
    value: postgresConnectionString
  }
}

resource cartHandoffKeySecret 'Microsoft.KeyVault/vaults/secrets@2023-07-01' = {
  parent: kv
  name: 'CartHandoffFunctionKey'
  properties: {
    value: cartHandoffFunctionKey
  }
}

resource instacartSecret 'Microsoft.KeyVault/vaults/secrets@2023-07-01' = if (!empty(instacartProxySecret)) {
  parent: kv
  name: 'InstacartProxySecret'
  properties: {
    value: instacartProxySecret
  }
}

resource instacartUrl 'Microsoft.KeyVault/vaults/secrets@2023-07-01' = if (!empty(instacartProxyUrl)) {
  parent: kv
  name: 'InstacartProxyUrl'
  properties: {
    value: instacartProxyUrl
  }
}

output keyVaultName string = kv.name
output keyVaultId string = kv.id
output keyVaultUri string = kv.properties.vaultUri
