import pandas as pd
import numpy as np

np.random.seed(42)

# ============================================================
# CONFIGURATION
# ============================================================

NORMAL_SAMPLES = 5000
ANOMALY_SAMPLES = 500


# ============================================================
# NORMAL TRANSACTIONS
# ============================================================

normal_amount = np.random.uniform(
    5, 30, NORMAL_SAMPLES
)

normal_average = np.random.uniform(
    8, 20, NORMAL_SAMPLES
)

normal_daily_spending = np.random.uniform(
    20, 90, NORMAL_SAMPLES
)

normal_frequency = np.random.randint(
    2, 15, NORMAL_SAMPLES
)

normal_spending_ratio = (
    normal_amount / normal_average
)

normal_recent_frequency = np.random.randint(
    0, 4, NORMAL_SAMPLES
)


normal_data = pd.DataFrame({

    "amount": normal_amount,

    "historical_average": normal_average,

    "daily_spending": normal_daily_spending,

    "frequency": normal_frequency,

    "spending_ratio": normal_spending_ratio,

    "recent_frequency": normal_recent_frequency,

    "label": 0

})


# ============================================================
# ANOMALOUS TRANSACTIONS
# ============================================================

anomaly_amount = np.random.uniform(
    60, 500, ANOMALY_SAMPLES
)

anomaly_average = np.random.uniform(
    8, 20, ANOMALY_SAMPLES
)

anomaly_daily_spending = np.random.uniform(
    120, 1000, ANOMALY_SAMPLES
)

anomaly_frequency = np.random.randint(
    20, 100, ANOMALY_SAMPLES
)

anomaly_spending_ratio = (
    anomaly_amount / anomaly_average
)

anomaly_recent_frequency = np.random.randint(
    5, 30, ANOMALY_SAMPLES
)


anomaly_data = pd.DataFrame({

    "amount": anomaly_amount,

    "historical_average": anomaly_average,

    "daily_spending": anomaly_daily_spending,

    "frequency": anomaly_frequency,

    "spending_ratio": anomaly_spending_ratio,

    "recent_frequency": anomaly_recent_frequency,

    "label": 1

})


# ============================================================
# COMBINE DATA
# ============================================================

dataset = pd.concat(
    [
        normal_data,
        anomaly_data
    ],
    ignore_index=True
)


# ============================================================
# SHUFFLE
# ============================================================

dataset = dataset.sample(
    frac=1,
    random_state=42
).reset_index(drop=True)


# ============================================================
# SAVE DATASET
# ============================================================

dataset.to_csv(
    "transactions.csv",
    index=False
)


# ============================================================
# OUTPUT
# ============================================================

print()
print("======================================")
print("Dataset generated successfully!")
print("======================================")

print(f"Total samples   : {len(dataset)}")
print(f"Normal samples  : {NORMAL_SAMPLES}")
print(f"Anomaly samples : {ANOMALY_SAMPLES}")

print()
print("Columns:")
print(list(dataset.columns))

print()
print("Saved as:")
print("transactions.csv")