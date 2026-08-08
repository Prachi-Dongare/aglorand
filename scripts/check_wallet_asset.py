import os

from app.blockchain.client import get_algod_client

ASSET_ID = 10458941
ADDRESS = os.getenv("ALGORAND_ADDRESS")

client = get_algod_client()

try:
    result = client.account_asset_info(ADDRESS, ASSET_ID)

    holding = result["asset-holding"]

    print("=" * 50)
    print("USDC WALLET HOLDING FOUND")
    print("=" * 50)
    print("Wallet   :", ADDRESS)
    print("Asset ID :", holding["asset-id"])
    print("Amount   :", holding["amount"])
    print("USDC     :", holding["amount"] / 1_000_000)
    print("Frozen   :", holding["is-frozen"])

except Exception as e:
    print("=" * 50)
    print("WALLET NOT OPTED INTO USDC")
    print("=" * 50)
    print(type(e).__name__)
    print(str(e))