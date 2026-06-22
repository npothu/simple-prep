// ---------------------------------------------------------------------------
// Module: identity
// User-assigned managed identity for the API. Granting roles to a stable,
// pre-created identity avoids the role-propagation chicken-and-egg that a
// system-assigned identity creates on first deploy.
// ---------------------------------------------------------------------------

@description('Azure region.')
param location string

@description('User-assigned identity name.')
param identityName string

resource identity 'Microsoft.ManagedIdentity/userAssignedIdentities@2023-01-31' = {
  name: identityName
  location: location
}

output id string = identity.id
output name string = identity.name
output principalId string = identity.properties.principalId
output clientId string = identity.properties.clientId
