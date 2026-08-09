import numpy as np
from datetime import datetime, timedelta


def extract_features(amount, transaction_history):
    """
    Extract risk features from timestamped transaction history.
    """

    # ---------------------------------------------------------
    # Convert transaction amounts to NumPy array
    # ---------------------------------------------------------

    amounts = np.array(
        [transaction["amount"] for transaction in transaction_history],
        dtype=float
    )

    # ---------------------------------------------------------
    # 1. Total historical spending
    # ---------------------------------------------------------

    daily_spending = np.sum(amounts)

    # ---------------------------------------------------------
    # 2. Average transaction amount
    # ---------------------------------------------------------

    if len(amounts) > 0:
        average_spending = np.mean(amounts)
    else:
        average_spending = 0.0

    # ---------------------------------------------------------
    # 3. Total number of transactions
    # ---------------------------------------------------------

    frequency = len(transaction_history)

    # ---------------------------------------------------------
    # 4. Spending ratio
    # ---------------------------------------------------------

    if average_spending > 0:
        spending_ratio = amount / average_spending
    else:
        spending_ratio = 0.0

    # ---------------------------------------------------------
    # 5. Recent transaction frequency
    #
    # Count transactions that happened within the
    # last 10 minutes relative to the newest transaction.
    # ---------------------------------------------------------

    recent_frequency = 0

    if transaction_history:

        timestamps = [
            datetime.fromisoformat(
                transaction["timestamp"]
            )
            for transaction in transaction_history
        ]

        latest_timestamp = max(timestamps)

        ten_minutes_ago = (
            latest_timestamp - timedelta(minutes=10)
        )

        recent_frequency = sum(
            timestamp >= ten_minutes_ago
            for timestamp in timestamps
        )

    # ---------------------------------------------------------
    # Return calculated features
    # ---------------------------------------------------------

    return {
        "daily_spending": float(daily_spending),

        "average_spending": float(average_spending),

        "frequency": int(frequency),

        "spending_ratio": float(spending_ratio),

        "recent_frequency": int(recent_frequency)
    }