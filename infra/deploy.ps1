# ---------------------------------------------------------------------------
# simple-prep - deploy helper
#
# Usage:
#   1. Edit infra/main.parameters.json (namePrefix, azureAd*, allowedOrigins,
#      linkbackBaseUrl, cartHandoffFunctionUrl, staticWebApp*).
#   2. Make sure you are logged into the correct tenant/subscription:
#        az login --tenant <tenant-id>
#        az account set --subscription <subscription-id>
#   3. Run:  ./infra/deploy.ps1 -ResourceGroup rg-simpleprep-iac -Location eastus2
#
# Secure values (Postgres password, cart-handoff function key) are prompted at
# runtime and never written to disk. The API image is built in ACR *after* the
# registry exists, so the first run does a two-phase deploy:
#   Phase 1: deploy infra (ACR etc.) with a placeholder image.
#   Phase 2: build/push the real image, then redeploy so the app uses it.
# ---------------------------------------------------------------------------

param(
    [Parameter(Mandatory = $true)] [string] $ResourceGroup,
    [string] $Location = 'eastus2',
    [string] $ParametersFile = "$PSScriptRoot/main.parameters.json",
    [string] $BicepFile = "$PSScriptRoot/main.bicep",
    [string] $ImageTag = 'v1'
)

$ErrorActionPreference = 'Stop'

Write-Host "Ensuring resource group $ResourceGroup ($Location)..."
az group create --name $ResourceGroup --location $Location --output none

# Secure inputs (not persisted)
$pgPwd = Read-Host "PostgreSQL admin password" -AsSecureString
$pgPwdPlain = [System.Runtime.InteropServices.Marshal]::PtrToStringAuto(
    [System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($pgPwd))
$chKey = Read-Host "Cart-handoff function key" -AsSecureString
$chKeyPlain = [System.Runtime.InteropServices.Marshal]::PtrToStringAuto(
    [System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($chKey))

# Derive ACR + image names from namePrefix in the parameters file.
$prefix = (Get-Content $ParametersFile -Raw | ConvertFrom-Json).parameters.namePrefix.value
$acrName = ($prefix -replace '-', '') + 'acr'
$acrName = $acrName.ToLower()
$image = "$acrName.azurecr.io/simpleprep-api:$ImageTag"

Write-Host "Phase 1: deploying infrastructure..."
az deployment group create `
    --resource-group $ResourceGroup `
    --template-file $BicepFile `
    --parameters $ParametersFile `
    --parameters pgAdminPassword=$pgPwdPlain cartHandoffFunctionKey=$chKeyPlain containerImage=$image `
    --output none

Write-Host "Phase 2: building API image in ACR ($acrName)..."
az acr build --registry $acrName --image "simpleprep-api:$ImageTag" "$PSScriptRoot/../SimplePrep.Api"

Write-Host "Phase 2b: redeploying so the Container App picks up the image..."
az deployment group create `
    --resource-group $ResourceGroup `
    --template-file $BicepFile `
    --parameters $ParametersFile `
    --parameters pgAdminPassword=$pgPwdPlain cartHandoffFunctionKey=$chKeyPlain containerImage=$image `
    --query "properties.outputs" -o json

Write-Host ""
Write-Host "Done. Next steps:"
Write-Host "  - Add Instacart provider secrets to Key Vault (InstacartProxySecret, InstacartProxyUrl)."
Write-Host "  - Apply EF migrations against the new Postgres server:"
Write-Host '      $env:ConnectionStrings__Default = "Host=<pgFqdn>;Database=simpleprep;Username=simpleprep;Password=<pwd>;SSL Mode=Require"'
Write-Host '      dotnet ef database update --project SimplePrep.Api'
Write-Host "  - Deploy the Function code (func azure functionapp publish <funcName>)."
