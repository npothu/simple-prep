// ---------------------------------------------------------------------------
// simple-prep - full deployment (Infrastructure as Code), modular.
//
// Orchestrates every Azure resource the project uses, via modules/:
//   - observability   : Log Analytics + Application Insights
//   - key-vault        : Key Vault + app secrets (Postgres conn, cart-handoff
//                        key, optional Instacart provider secrets)
//   - registry         : Azure Container Registry
//   - postgres         : PostgreSQL Flexible Server (+ db, firewall, pgvector)
//   - identity         : user-assigned identity for the API
//   - container-app    : Container Apps env + SimplePrep.Api app (+ RBAC, CORS)
//   - function-app     : cart-handoff Function (Flex Consumption) (+ RBAC)
//   - static-web-app   : Static Web App that hosts SimplePrep.Web.Mock
//
// Design notes:
//   - The live dev environment was built by hand (system-assigned API identity,
//     ACR admin creds). This template encodes the *canonical* shape using a
//     user-assigned identity (no admin creds, no role-propagation race). Deploy
//     it into a FRESH resource group to avoid colliding with hand-built names.
//   - Secrets are never hard-coded; they arrive as @secure() params and are
//     written into Key Vault by ARM (control-plane), so the deployer needs only
//     Contributor, not Key Vault data-plane access.
//   - SWA custom domains are opt-in (they block on DNS validation), and EF
//     migrations are applied separately after Postgres exists.
// ---------------------------------------------------------------------------

targetScope = 'resourceGroup'

// ----------------------------- Parameters ----------------------------------

@description('Azure region for most resources.')
param location string = resourceGroup().location

@description('Prefix used to name resources, e.g. "simpleprep-dev".')
@minLength(3)
@maxLength(17)
param namePrefix string = 'simpleprep-dev'

@description('Region for PostgreSQL (region-restricted on some subscriptions).')
param postgresLocation string = location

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

@description('Optional dev machine IP to allow through the Postgres firewall (for EF migrations). Empty to skip.')
param devClientIp string = ''

@description('Entra (CIAM) tenant id the API validates tokens against.')
param azureAdTenantId string

@description('Server app registration client id (token audience).')
param azureAdClientId string

@description('Allowed browser origins for CORS, e.g. [ "https://panoprep.com", "https://www.panoprep.com" ].')
param allowedOrigins array = [ 'http://localhost:5173' ]

@description('Base URL used to build cart-handoff linkbacks.')
param linkbackBaseUrl string = 'http://localhost:5173'

@description('Full URL of the cart-handoff Function endpoint (without the ?code= key).')
param cartHandoffFunctionUrl string

@description('Cart-handoff Function host key (sent via x-functions-key). Stored in Key Vault.')
@secure()
param cartHandoffFunctionKey string

@description('Optional Instacart proxy shared secret (stored in Key Vault).')
@secure()
param instacartProxySecret string = ''

@description('Optional Instacart proxy URL (stored in Key Vault).')
@secure()
param instacartProxyUrl string = ''

@description('Fully-qualified API container image, e.g. <acr>.azurecr.io/simpleprep-api:v1')
param containerImage string

@description('Function runtime stack for the cart-handoff Flex Consumption app.')
param functionRuntimeName string = 'dotnet-isolated'

@description('Function runtime version.')
param functionRuntimeVersion string = '8.0'

@description('Static Web App name.')
param staticWebAppName string = '${namePrefix}-web'

@description('Static Web App region (Free SKU is region-restricted).')
@allowed([ 'eastus2', 'centralus', 'westus2', 'westeurope', 'eastasia' ])
param staticWebAppLocation string = 'eastus2'

@description('Custom domains to attach to the Static Web App. Empty by default (attaching blocks on DNS validation).')
param staticWebAppCustomDomains array = []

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

// Connection string built from Postgres params (server FQDN is deterministic).
var pgFqdn = '${pgName}.postgres.database.azure.com'
var pgConnectionString = 'Host=${pgFqdn};Database=${databaseName};Username=${pgAdminUser};Password=${pgAdminPassword};SSL Mode=Require'

// ------------------------------ Modules ------------------------------------

module observability 'modules/observability.bicep' = {
  name: 'observability'
  params: {
    location: location
    logAnalyticsName: lawName
    appInsightsName: appiName
  }
}

module keyVault 'modules/key-vault.bicep' = {
  name: 'key-vault'
  params: {
    location: location
    keyVaultName: kvName
    tenantId: subscription().tenantId
    postgresConnectionString: pgConnectionString
    cartHandoffFunctionKey: cartHandoffFunctionKey
    instacartProxySecret: instacartProxySecret
    instacartProxyUrl: instacartProxyUrl
  }
}

module registry 'modules/registry.bicep' = {
  name: 'registry'
  params: {
    location: location
    registryName: acrName
  }
}

module postgres 'modules/postgres.bicep' = {
  name: 'postgres'
  params: {
    location: postgresLocation
    serverName: pgName
    adminUser: pgAdminUser
    adminPassword: pgAdminPassword
    databaseName: databaseName
    version: postgresVersion
    tenantId: subscription().tenantId
    devClientIp: devClientIp
  }
}

module identity 'modules/identity.bicep' = {
  name: 'identity'
  params: {
    location: location
    identityName: apiIdentityName
  }
}

module containerApp 'modules/container-app.bicep' = {
  name: 'container-app'
  params: {
    location: location
    environmentName: caeName
    appName: apiName
    logAnalyticsName: observability.outputs.logAnalyticsName
    appInsightsName: observability.outputs.appInsightsName
    registryName: registry.outputs.registryName
    registryLoginServer: registry.outputs.loginServer
    keyVaultName: keyVault.outputs.keyVaultName
    keyVaultUri: keyVault.outputs.keyVaultUri
    identityId: identity.outputs.id
    identityPrincipalId: identity.outputs.principalId
    containerImage: containerImage
    azureAdTenantId: azureAdTenantId
    azureAdClientId: azureAdClientId
    allowedOrigins: allowedOrigins
    linkbackBaseUrl: linkbackBaseUrl
    cartHandoffFunctionUrl: cartHandoffFunctionUrl
  }
}

module functionApp 'modules/function-app.bicep' = {
  name: 'function-app'
  params: {
    location: location
    functionAppName: funcName
    planName: funcPlanName
    storageAccountName: funcStgName
    appInsightsName: observability.outputs.appInsightsName
    keyVaultName: keyVault.outputs.keyVaultName
    runtimeName: functionRuntimeName
    runtimeVersion: functionRuntimeVersion
  }
}

module staticWebApp 'modules/static-web-app.bicep' = {
  name: 'static-web-app'
  params: {
    name: staticWebAppName
    location: staticWebAppLocation
    customDomains: staticWebAppCustomDomains
  }
}

// ------------------------------- Outputs -----------------------------------

output apiUrl string = containerApp.outputs.url
output apiFqdn string = containerApp.outputs.fqdn
output acrLoginServer string = registry.outputs.loginServer
output postgresFqdn string = postgres.outputs.fullyQualifiedDomainName
output keyVaultUri string = keyVault.outputs.keyVaultUri
output functionHostName string = functionApp.outputs.defaultHostName
output apiIdentityPrincipalId string = identity.outputs.principalId
output staticWebAppHostname string = staticWebApp.outputs.defaultHostname
output staticWebAppName string = staticWebApp.outputs.name
