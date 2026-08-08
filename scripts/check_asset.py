from app.blockchain.client import get_algod_client

ASSET_ID = 10458941

client = get_algod_client()

try:
    asset = client.asset_info(ASSET_ID)

    print("=" * 50)
    print("ASSET FOUND")
    print("=" * 50)

    params = asset["params"]

    print("Asset ID   :", asset["index"])
    print("Name       :", params.get("name"))
    print("Unit Name  :", params.get("unit-name"))
    print("Decimals   :", params.get("decimals"))
    print("Total      :", params.get("total"))
    print("Creator    :", params.get("creator"))
    print("URL        :", params.get("url"))

except Exception as e:
    print("Asset lookup failed")
    print(type(e).__name__)
    print(str(e))