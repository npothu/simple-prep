// ---------------------------------------------------------------------------
// Module: postgres
// PostgreSQL Flexible Server + application database, firewall rules, and the
// pgvector extension allow-list.
// ---------------------------------------------------------------------------

@description('Azure region. Note: Flexible Server is region-restricted on some subscriptions (e.g. Azure for Students); the live server is in eastus2.')
param location string

@description('Flexible Server name.')
param serverName string

@description('Administrator login.')
param adminUser string

@description('Administrator password.')
@secure()
param adminPassword string

@description('Application database name.')
param databaseName string

@description('PostgreSQL major version.')
@allowed([ '14', '15', '16', '17', '18' ])
param version string = '16'

@description('Tenant id for Entra (Microsoft Entra) auth on the server.')
param tenantId string

@description('Optional dev machine IP allowed through the firewall (for EF migrations). Empty to skip.')
param devClientIp string = ''

@description('SKU name.')
param skuName string = 'Standard_B1ms'

@description('SKU tier.')
param skuTier string = 'Burstable'

@description('Storage size in GB.')
param storageSizeGB int = 32

resource postgres 'Microsoft.DBforPostgreSQL/flexibleServers@2024-08-01' = {
  name: serverName
  location: location
  sku: {
    name: skuName
    tier: skuTier
  }
  properties: {
    version: version
    administratorLogin: adminUser
    administratorLoginPassword: adminPassword
    storage: { storageSizeGB: storageSizeGB }
    backup: { backupRetentionDays: 7, geoRedundantBackup: 'Disabled' }
    highAvailability: { mode: 'Disabled' }
    authConfig: {
      activeDirectoryAuth: 'Enabled'
      passwordAuth: 'Enabled'
      tenantId: tenantId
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
resource fwAzure 'Microsoft.DBforPostgreSQL/flexibleServers/firewallRules@2024-08-01' = {
  parent: postgres
  name: 'AllowAzureServices'
  properties: {
    startIpAddress: '0.0.0.0'
    endIpAddress: '0.0.0.0'
  }
}

// Optional: allow a dev machine for EF migrations.
resource fwDev 'Microsoft.DBforPostgreSQL/flexibleServers/firewallRules@2024-08-01' = if (!empty(devClientIp)) {
  parent: postgres
  name: 'AllowDevMachine'
  properties: {
    startIpAddress: devClientIp
    endIpAddress: devClientIp
  }
}

// Allow-list the pgvector extension (must precede CREATE EXTENSION vector).
resource extensions 'Microsoft.DBforPostgreSQL/flexibleServers/configurations@2024-08-01' = {
  parent: postgres
  name: 'azure.extensions'
  properties: {
    value: 'VECTOR'
    source: 'user-override'
  }
}

output serverName string = postgres.name
output fullyQualifiedDomainName string = postgres.properties.fullyQualifiedDomainName
