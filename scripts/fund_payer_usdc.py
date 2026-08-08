import os

from algosdk import mnemonic
from algosdk.transaction import AssetTransferTxn, wait_for_confirmation
from dotenv import load_dotenv

from app.blockchain.client import get_algod_client

load_dotenv(".env")

SERVICE_ADDRESS = os.getenv("ALGORAND_ADDRESS")
SERVICE_MNEMONIC = os.getenv("ALGORAND_MNEMONIC")

PAYER_ADDRESS = "GJ23I7DVW36BNUMX2VFILRANARQEM46ZIQKQRF3TWQLP3V72THUSC2K2WA"

USDC_ASSET_ID = 10458941

# 1 USDC = 1,000,000 base units
USDC_AMOUNT = 1_000_000


def main():
    if not SERVICE_ADDRESS:
        raise RuntimeError("ALGORAND_ADDRESS is missing")

    if not SERVICE_MNEMONIC:
        raise RuntimeError("ALGORAND_MNEMONIC is missing")

    client = get_algod_client()

    # Safety check: make sure the configured mnemonic belongs
    # to the configured service address.
    derived_address = mnemonic.to_private_key(SERVICE_MNEMONIC)

    from algosdk import account

    if account.address_from_private_key(derived_address) != SERVICE_ADDRESS:
        raise RuntimeError(
            "ALGORAND_MNEMONIC does not match ALGORAND_ADDRESS"
        )

    params = client.suggested_params()

    txn = AssetTransferTxn(
        sender=SERVICE_ADDRESS,
        sp=params,
        receiver=PAYER_ADDRESS,
        amt=USDC_AMOUNT,
        index=USDC_ASSET_ID,
    )

    private_key = mnemonic.to_private_key(SERVICE_MNEMONIC)
    signed_txn = txn.sign(private_key)

    txid = client.send_transaction(signed_txn)

    print("USDC transfer submitted")
    print("TXID:", txid)

    confirmation = wait_for_confirmation(client, txid)

    print("Confirmed round:", confirmation.get("confirmed-round"))
    print("Sender:", SERVICE_ADDRESS)
    print("Receiver:", PAYER_ADDRESS)
    print("Asset ID:", USDC_ASSET_ID)
    print("Amount:", USDC_AMOUNT)
    print("Amount USDC:", USDC_AMOUNT / 1_000_000)


if __name__ == "__main__":
    main()