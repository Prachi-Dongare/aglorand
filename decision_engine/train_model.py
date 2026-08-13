import pandas as pd
import joblib

from anomaly_model import AnomalyDetector


# ============================================================
# CONFIGURATION
# ============================================================

DATASET_PATH = "transactions.csv"

MODEL_PATH = "anomaly_model.pkl"


# ============================================================
# LOAD DATASET
# ============================================================

df = pd.read_csv(
    DATASET_PATH
)


print()
print("======================================")
print("Dataset loaded")
print("======================================")

print(
    f"Total rows: {len(df)}"
)


# ============================================================
# FEATURES
# ============================================================

FEATURE_COLUMNS = [

    "amount",

    "historical_average",

    "daily_spending",

    "frequency",

    "spending_ratio",

    "recent_frequency"

]


# ============================================================
# CHECK COLUMNS
# ============================================================

missing_columns = [

    column

    for column
    in FEATURE_COLUMNS

    if column not in df.columns

]


if missing_columns:

    raise ValueError(

        "Missing columns: "
        + str(missing_columns)

    )


# ============================================================
# TRAINING DATA
# ============================================================

X = df[
    FEATURE_COLUMNS
]


# ============================================================
# CREATE MODEL
# ============================================================

detector = AnomalyDetector()


# ============================================================
# TRAIN
# ============================================================

detector.train(

    X.values.tolist()

)


# ============================================================
# SAVE MODEL
# ============================================================

joblib.dump(

    detector,

    MODEL_PATH

)


# ============================================================
# OUTPUT
# ============================================================

print()
print("======================================")
print("Isolation Forest trained!")
print("======================================")

print(
    f"Training samples: {len(X)}"
)

print()
print("Features:")

for feature in FEATURE_COLUMNS:

    print(
        f"  ✓ {feature}"
    )

print()
print(
    f"Model saved as: {MODEL_PATH}"
)