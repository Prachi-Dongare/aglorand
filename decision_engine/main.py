from fastapi import FastAPI
from pydantic import BaseModel
from typing import List, Dict

from features import extract_features


# ============================================================
# 1. FASTAPI APPLICATION
# ============================================================

app = FastAPI(
    title="TrustLedger AI - Decision Engine",
    description="Pre-settlement payment risk evaluation engine",
    version="4.0.0"
)


# ============================================================
# 2. PAYMENT REQUEST MODEL
# ============================================================

class PaymentRequest(BaseModel):

    request_id: str

    amount: float

    wallet: str

    receiver: str

    api: str

    # Timestamped transaction history
    transaction_history: List[Dict]

    wallet_age: float


# ============================================================
# 3. ENTERPRISE POLICIES
# ============================================================

DAILY_LIMIT = 100.0

MAX_TRANSACTION_AMOUNT = 50.0

MAX_FREQUENCY = 20

MAX_RECENT_FREQUENCY = 3

NEW_WALLET_DAYS = 1.0

SPENDING_SPIKE_MULTIPLIER = 5.0


# ============================================================
# 4. BLACKLISTED RECEIVERS
# ============================================================

BLACKLISTED_RECEIVERS = {

    "BLACKLISTED_WALLET_1",

    "BLACKLISTED_WALLET_2"

}


# ============================================================
# 5. RULE ENGINE
# ============================================================

def evaluate_rules(payment: PaymentRequest, features: dict):

    risk_score = 0

    reasons = []

    risk_factors = {}


    # ========================================================
    # RULE 1 — HIGH TRANSACTION AMOUNT
    # ========================================================

    if payment.amount > MAX_TRANSACTION_AMOUNT:

        risk_score += 30

        reasons.append(
            "Transaction amount exceeds maximum allowed limit"
        )

        risk_factors["high_transaction_amount"] = 30


    # ========================================================
    # RULE 2 — DAILY SPENDING LIMIT
    # ========================================================

    projected_daily_spending = (
        features["daily_spending"]
        + payment.amount
    )

    if projected_daily_spending > DAILY_LIMIT:

        risk_score += 50

        reasons.append(
            "Daily spending limit exceeded"
        )

        risk_factors["daily_limit_exceeded"] = 50


    # ========================================================
    # RULE 3 — BLACKLISTED RECEIVER
    # ========================================================

    if payment.receiver in BLACKLISTED_RECEIVERS:

        risk_score += 50

        reasons.append(
            "Receiver is blacklisted"
        )

        risk_factors["blacklisted_receiver"] = 50


    # ========================================================
    # RULE 4 — NEW WALLET
    # ========================================================

    if payment.wallet_age < NEW_WALLET_DAYS:

        risk_score += 20

        reasons.append(
            "Wallet is newly created"
        )

        risk_factors["new_wallet"] = 20


    # ========================================================
    # RULE 5 — SPENDING SPIKE
    # ========================================================

    if features["spending_ratio"] >= SPENDING_SPIKE_MULTIPLIER:

        risk_score += 25

        reasons.append(
            "Abnormal spending spike detected"
        )

        risk_factors["spending_spike"] = 25


    # ========================================================
    # RULE 6 — HIGH TOTAL TRANSACTION FREQUENCY
    # ========================================================

    if features["frequency"] > MAX_FREQUENCY:

        risk_score += 15

        reasons.append(
            "Unusually high transaction frequency"
        )

        risk_factors["high_frequency"] = 15


    # ========================================================
    # RULE 7 — RAPID TRANSACTION ACTIVITY
    # ========================================================

    if features["recent_frequency"] > MAX_RECENT_FREQUENCY:

        risk_score += 20

        reasons.append(
            "Too many transactions within a short time period"
        )

        risk_factors["rapid_transaction_activity"] = 20


    # ========================================================
    # LIMIT RISK SCORE TO 100
    # ========================================================

    risk_score = min(risk_score, 100)


    return {

        "risk_score": risk_score,

        "reasons": reasons,

        "risk_factors": risk_factors

    }


# ============================================================
# 6. DECISION LOGIC
# ============================================================

def make_decision(risk_score):

    if risk_score < 30:

        return "Approved"

    elif risk_score <= 70:

        return "Review"

    else:

        return "Blocked"


# ============================================================
# 7. MAIN PAYMENT EVALUATION
# ============================================================

def evaluate_payment(payment: PaymentRequest):

    # --------------------------------------------------------
    # STEP 1 — FEATURE EXTRACTION
    # --------------------------------------------------------

    features = extract_features(

        payment.amount,

        payment.transaction_history

    )


    # --------------------------------------------------------
    # STEP 2 — RULE ENGINE
    # --------------------------------------------------------

    rule_result = evaluate_rules(

        payment,

        features

    )


    risk_score = rule_result["risk_score"]

    reasons = rule_result["reasons"]

    risk_factors = rule_result["risk_factors"]


    # --------------------------------------------------------
    # STEP 3 — FINAL DECISION
    # --------------------------------------------------------

    decision = make_decision(

        risk_score

    )


    # --------------------------------------------------------
    # STEP 4 — NORMAL TRANSACTION
    # --------------------------------------------------------

    if len(reasons) == 0:

        reasons.append(

            "No suspicious behaviour detected"

        )


    # --------------------------------------------------------
    # STEP 5 — RETURN DECISION EVIDENCE
    # --------------------------------------------------------

    return {

        "request_id":
            payment.request_id,

        "decision":
            decision,

        "risk_score":
            risk_score,

        "reasons":
            reasons,

        "risk_factors":
            risk_factors,

        "features": {

            "daily_spending":
                features["daily_spending"],

            "average_spending":
                features["average_spending"],

            "frequency":
                features["frequency"],

            "spending_ratio":
                features["spending_ratio"],

            "recent_frequency":
                features["recent_frequency"]

        },

        "payment_details": {

            "amount":
                payment.amount,

            "wallet":
                payment.wallet,

            "receiver":
                payment.receiver,

            "api":
                payment.api

        }

    }


# ============================================================
# 8. EVALUATE PAYMENT API
# ============================================================

@app.post("/evaluate-payment")
def evaluate_payment_endpoint(
    payment: PaymentRequest
):

    return evaluate_payment(payment)


# ============================================================
# 9. HOME / HEALTH CHECK
# ============================================================

@app.get("/")
def home():

    return {

        "service":
            "TrustLedger AI Decision Engine",

        "status":
            "online"

    }