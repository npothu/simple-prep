// ---------------------------------------------------------------------------
// simple-prep - frontend host (Azure Static Web Apps)
//
// Provisions the Static Web App that serves SimplePrep.Web.Mock.
//
// Design notes:
//   - No source-control repo is linked here. Content is deployed via GitHub
//     Actions using the app's deployment token (see
//     .github/workflows/azure-static-web-apps.yml), which keeps infra (Bicep)
//     and content deployment (CI) cleanly separated.
//   - Free SKU: supports 2 custom domains (apex + www) and free managed TLS.
//   - Custom domains are intentionally NOT defined here. Adding a
//     Microsoft.Web/staticSites/customDomains resource blocks on DNS
//     validation, which can't succeed until the Cloudflare records exist.
//     Attach the domains after DNS is configured (Phase 4).
//   - Free SKU is only available in a subset of regions; eastus2 is used even
//     though the resource group is in eastus.
// ---------------------------------------------------------------------------

targetScope = 'resourceGroup'

@description('Static Web App name.')
param name string = 'simpleprep-dev-web'

@description('Region for the Static Web App (Free SKU is region-restricted).')
@allowed([ 'eastus2', 'centralus', 'westus2', 'westeurope', 'eastasia' ])
param location string = 'eastus2'

resource staticSite 'Microsoft.Web/staticSites@2023-12-01' = {
  name: name
  location: location
  sku: {
    name: 'Free'
    tier: 'Free'
  }
  properties: {
    // Allow staticwebapp.config.json (routes/redirects) to take effect.
    allowConfigFileUpdates: true
    // No linked repo; deployments come from GitHub Actions with the token.
    provider: 'Custom'
  }
}

output defaultHostname string = staticSite.properties.defaultHostname
output staticSiteName string = staticSite.name
output staticSiteId string = staticSite.id
