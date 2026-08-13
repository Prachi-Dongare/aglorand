import numpy as np

from datetime import datetime, timedelta


# ============================================================
# RULE ENGINE FEATURES
# ============================================================

def extract_features(
    amount,
    transaction_history
):

    # --------------------------------------------------------
    # Extract historical amounts
    # --------------------------------------------------------

    amounts = np.array(
        [
            float(transaction["amount"])
            for transaction in transaction_history
        ],
        dtype=float
    )


    # --------------------------------------------------------
    # Daily spending
    # --------------------------------------------------------

    if len(amounts) > 0:

        daily_spending = float(
            np.sum(amounts)
        )

    else:

        daily_spending = 0.0


    # --------------------------------------------------------
    # Historical average
    # --------------------------------------------------------

    if len(amounts) > 0:

        average_spending = float(
            np.mean(amounts)
        )

    else:

        average_spending = 0.0


    # --------------------------------------------------------
    # Transaction frequency
    # --------------------------------------------------------

    frequency = len(
        transaction_history
    )


    # --------------------------------------------------------
    # Spending ratio
    # --------------------------------------------------------

    if average_spending > 0:

        spending_ratio = (
            float(amount)
            /
            average_spending
        )

    else:

        spending_ratio = 0.0


    # --------------------------------------------------------
    # Recent transaction frequency
    # --------------------------------------------------------

    recent_frequency = 0

    if transaction_history:

        timestamps = [

            datetime.fromisoformat(
                transaction["timestamp"]
            )

            for transaction
            in transaction_history

        ]

        latest_timestamp = max(
            timestamps
        )

        recent_window = (
            latest_timestamp
            - timedelta(minutes=10)
        )

        recent_frequency = sum(

            timestamp >= recent_window

            for timestamp
            in timestamps

        )


    # --------------------------------------------------------
    # Return
    # --------------------------------------------------------

    return {

        "daily_spending":
            float(daily_spending),

        "average_spending":
            float(average_spending),

        "frequency":
            int(frequency),

        "spending_ratio":
            float(spending_ratio),

        "recent_frequency":
            int(recent_frequency)

    }


# ============================================================
# ISOLATION FOREST FEATURES
# ============================================================

def build_anomaly_features(
    amount,
    transaction_history
):

    amounts = np.array(

        [
            float(transaction["amount"])
            for transaction
            in transaction_history
        ],

        dtype=float

    )


    # --------------------------------------------------------
    # Historical average
    # --------------------------------------------------------

    if len(amounts) > 0:

        historical_average = float(
            np.mean(amounts)
        )

    else:

        historical_average = 0.0


    # --------------------------------------------------------
    # Historical / daily spending
    # --------------------------------------------------------

    if len(amounts) > 0:

        daily_spending = float(
            np.sum(amounts)
        )

    else:

        daily_spending = 0.0


    # --------------------------------------------------------
    # Frequency
    # --------------------------------------------------------

    frequency = len(
        transaction_history
    )


    # --------------------------------------------------------
    # Spending ratio
    # --------------------------------------------------------

    if historical_average > 0:

        spending_ratio = (

            float(amount)
            /
            historical_average

        )

    else:

        spending_ratio = 0.0


    # --------------------------------------------------------
    # Recent frequency
    # --------------------------------------------------------

    recent_frequency = 0

    if transaction_history:

        timestamps = [

            datetime.fromisoformat(
                transaction["timestamp"]
            )

            for transaction
            in transaction_history

        ]

        latest_timestamp = max(
            timestamps
        )

        recent_window = (
            latest_timestamp
            - timedelta(minutes=10)
        )

        recent_frequency = sum(

            timestamp >= recent_window

            for timestamp
            in timestamps

        )


    # ========================================================
    # IMPORTANT:
    #
    # ORDER MUST MATCH TRAINING DATA
    # ========================================================

    return [

        float(amount),

        historical_average,

        daily_spending,

        float(frequency),

        float(spending_ratio),

        float(recent_frequency)

    ]