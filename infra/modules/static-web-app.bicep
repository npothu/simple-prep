// ---------------------------------------------------------------------------
// Module: static-web-app
// Azure Static Web App that hosts SimplePrep.Web.Mock. No linked repo; content
// is deployed by GitHub Actions using the deployment token.
//
// Custom domains are opt-in via the customDomains parameter. They are empty by
// default because a customDomains child resource blocks on DNS validation,
// which can't pass until the Cloudflare records exist. Attach domains only
// after DNS is configured (apex uses dns-txt-token; subdomains use cname-
// delegation).
// ---------------------------------------------------------------------------

@description('Static Web App name.')
param name string

@description('Region (Free SKU is region-restricted).')
@allowed([ 'eastus2', 'centralus', 'westus2', 'westeurope', 'eastasia' ])
param location string = 'eastus2'

@description('SKU tier/name.')
@allowed([ 'Free', 'Standard' ])
param sku string = 'Free'

@description('Custom domains to attach (e.g. [ "panoprep.com", "www.panoprep.com" ]). Requires DNS to already validate.')
param customDomains array = []

@description('Validation method for attached custom domains.')
@allowed([ 'cname-delegation', 'dns-txt-token' ])
param domainValidationMethod string = 'cname-delegation'

resource staticSite 'Microsoft.Web/staticSites@2023-12-01' = {
  name: name
  location: location
  sku: {
    name: sku
    tier: sku
  }
  properties: {
    allowConfigFileUpdates: true
    provider: 'Custom'
  }
}

resource domains 'Microsoft.Web/staticSites/customDomains@2023-12-01' = [for domain in customDomains: {
  parent: staticSite
  name: domain
  properties: {
    validationMethod: domainValidationMethod
  }
}]

output name string = staticSite.name
output id string = staticSite.id
output defaultHostname string = staticSite.properties.defaultHostname
