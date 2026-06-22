// ---------------------------------------------------------------------------
// Module: registry
// Azure Container Registry. Admin user disabled; pulls are done with a managed
// identity granted AcrPull (see container-app module).
// ---------------------------------------------------------------------------

@description('Azure region.')
param location string

@description('ACR name (alphanumeric, globally unique).')
param registryName string

@description('ACR SKU.')
@allowed([ 'Basic', 'Standard', 'Premium' ])
param sku string = 'Basic'

resource acr 'Microsoft.ContainerRegistry/registries@2023-07-01' = {
  name: registryName
  location: location
  sku: { name: sku }
  properties: {
    adminUserEnabled: false
  }
}

output registryName string = acr.name
output registryId string = acr.id
output loginServer string = acr.properties.loginServer
