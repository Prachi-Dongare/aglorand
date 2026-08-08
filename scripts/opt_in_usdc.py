import sys
from typing import Final

from algosdk import mnemonic
from algosdk.transaction import AssetTransferTxn, wait_for_confirmation

from app.blockchain.client import get_algod_client
from app.config import get_algorand_address, get_algorand_mnemonic

USDC_ASSET_ID: Final = 10458941


def prompt_user_confirmation() -> bool:
    answer = input("Type YES to continue: ").strip()
    return answer == "YES"


def main() -> int:
    try:
        address = get_algorand_address()
        mnem = get_algorand_mnemonic()
        client = get_algod_client()

        client.asset_info(USDC_ASSET_ID)

        print("USDC ASA:", USDC_ASSET_ID)
        print("Wallet:", address)
        print("Transaction type: USDC Asset Opt-In")
        print("Amount: 0 USDC")
        print()

        if not prompt_user_confirmation():
            print("Opt-in cancelled.")
            return 0

        params = client.suggested_params()
        txn = AssetTransferTxn(
            sender=address,
            receiver=address,
            amt=0,
            index=USDC_ASSET_ID,
            sp=params,
        )

        private_key = mnemonic.to_private_key(mnem)
        signed_txn = txn.sign(private_key)

        txid = client.send_transaction(signed_txn)
        print("Transaction ID:", txid)

        confirmed_txn = wait_for_confirmation(client, txid)
        confirmed_round = confirmed_txn.get("confirmed-round")
        print("Confirmed round:", confirmed_round)

        return 0
    except Exception:
        print("ERROR: Opt-in failed. Please check your configuration and network connectivity.")
        return 1


if __name__ == "__main__":
    raise SystemExit(main())