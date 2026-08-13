from fastapi import FastAPI, HTTPException

from pydantic import BaseModel

from typing import List, Dict

from datetime import datetime, timezone

import uuid
import joblib

from features import (
    extract_features,
    build_anomaly_features
)


# ============================================================
# FASTAPI
# ============================================================

app = FastAPI(

    title="TrustLedger AI - Decision Engine",

    description=(
        "Intelligent payment risk evaluation "
        "using Rule Engine + Isolation Forest"
    ),

    version="1.0.0"

)


# ============================================================
# LOAD MODEL
# ============================================================

try:

    anomaly_detector = joblib.load(
        "anomaly_model.pkl"
    )

except FileNotFoundError:

    anomaly_detector = None


# ============================================================
# PAYMENT REQUEST
# ============================================================

class PaymentRequest(BaseModel):

    request_id: str

    amount: float

    wallet: str

    receiver: str

    api: str

    wallet_age: float

    transaction_history: List[Dict]


# ============================================================
# POLICIES
# ============================================================

DAILY_LIMIT = 100.0

MAX_TRANSACTION_AMOUNT = 50.0

MAX_FREQUENCY = 20

MAX_RECENT_FREQUENCY = 3

NEW_WALLET_DAYS = 1.0

SPENDING_SPIKE_MULTIPLIER = 5.0


# ============================================================
# BLACKLIST
# ============================================================

BLACKLISTED_RECEIVERS = {

    "BLACKLISTED_WALLET_1",

    "BLACKLISTED_WALLET_2"

}


# ============================================================
# RULE ENGINE
# ============================================================

def evaluate_rules(
    payment,
    features
):

    risk_score = 0

    reasons = []

    risk_factors = {}

    rules_triggered = []


    # ========================================================
    # RULE 1
    # ========================================================

    if payment.amount > MAX_TRANSACTION_AMOUNT:

        risk_score += 30

        reasons.append(
            "Transaction amount exceeds maximum allowed limit"
        )

        risk_factors[
            "high_transaction_amount"
        ] = 30

        rules_triggered.append({

            "rule":
                "High Transaction Amount",

            "weight":
                30,

            "status":
                "Triggered",

            "evidence":

                f"Amount = {payment.amount}, "
                f"limit = {MAX_TRANSACTION_AMOUNT}"

        })


    # ========================================================
    # RULE 2
    # ========================================================

    projected_daily_spending = (

        features["daily_spending"]

        +

        payment.amount

    )


    if projected_daily_spending > DAILY_LIMIT:

        risk_score += 50

        reasons.append(
            "Daily spending limit exceeded"
        )

        risk_factors[
            "daily_limit_exceeded"
        ] = 50

        rules_triggered.append({

            "rule":
                "Daily Spending Limit",

            "weight":
                50,

            "status":
                "Triggered",

            "evidence":

                f"Projected spending = "
                f"{projected_daily_spending:.2f}, "
                f"limit = {DAILY_LIMIT}"

        })


    # ========================================================
    # RULE 3
    # ========================================================

    if payment.receiver in BLACKLISTED_RECEIVERS:

        risk_score += 50

        reasons.append(
            "Receiver is blacklisted"
        )

        risk_factors[
            "blacklisted_receiver"
        ] = 50

        rules_triggered.append({

            "rule":
                "Blacklisted Receiver",

            "weight":
                50,

            "status":
                "Triggered",

            "evidence":
                "Receiver exists in blacklist"

        })


    # ========================================================
    # RULE 4
    # ========================================================

    if payment.wallet_age < NEW_WALLET_DAYS:

        risk_score += 20

        reasons.append(
            "Wallet is newly created"
        )

        risk_factors[
            "new_wallet"
        ] = 20

        rules_triggered.append({

            "rule":
                "New Wallet",

            "weight":
                20,

            "status":
                "Triggered",

            "evidence":

                f"Wallet age = "
                f"{payment.wallet_age} days"

        })


    # ========================================================
    # RULE 5
    # ========================================================

    if (

        features["spending_ratio"]

        >=

        SPENDING_SPIKE_MULTIPLIER

    ):

        risk_score += 25

        reasons.append(
            "Abnormal spending spike detected"
        )

        risk_factors[
            "spending_spike"
        ] = 25

        rules_triggered.append({

            "rule":
                "Spending Spike",

            "weight":
                25,

            "status":
                "Triggered",

            "evidence":

                f"Spending ratio = "
                f"{features['spending_ratio']:.2f}x"

        })


    # ========================================================
    # RULE 6
    # ========================================================

    if features["frequency"] > MAX_FREQUENCY:

        risk_score += 15

        reasons.append(
            "Unusually high transaction frequency"
        )

        risk_factors[
            "high_frequency"
        ] = 15

        rules_triggered.append({

            "rule":
                "High Transaction Frequency",

            "weight":
                15,

            "status":
                "Triggered",

            "evidence":

                f"Frequency = "
                f"{features['frequency']}, "
                f"limit = {MAX_FREQUENCY}"

        })


    # ========================================================
    # RULE 7
    # ========================================================

    if (

        features["recent_frequency"]

        >

        MAX_RECENT_FREQUENCY

    ):

        risk_score += 20

        reasons.append(
            "Too many transactions within a short time period"
        )

        risk_factors[
            "rapid_transaction_activity"
        ] = 20

        rules_triggered.append({

            "rule":
                "Rapid Transaction Activity",

            "weight":
                20,

            "status":
                "Triggered",

            "evidence":

                f"Recent transactions = "
                f"{features['recent_frequency']}, "
                f"limit = {MAX_RECENT_FREQUENCY}"

        })


    # ========================================================
    # CAP
    # ========================================================

    risk_score = min(
        risk_score,
        100
    )


    return {

        "risk_score":
            int(risk_score),

        "reasons":
            reasons,

        "risk_factors":
            risk_factors,

        "rules_triggered":
            rules_triggered

    }


# ============================================================
# ANOMALY EXPLANATION
# ============================================================

def generate_anomaly_explanation(

    payment,

    features,

    anomaly_result

):

    explanations = []


    if features["spending_ratio"] >= 3:

        explanations.append(

            f"Payment amount is "
            f"{features['spending_ratio']:.2f}x "
            f"the historical average."

        )


    if features["recent_frequency"] > 3:

        explanations.append(

            f"{features['recent_frequency']} "
            f"transactions occurred within "
            f"the recent activity window."

        )


    if features["daily_spending"] > DAILY_LIMIT:

        explanations.append(

            "Historical spending exceeds "
            "the enterprise daily limit."

        )


    if anomaly_result["is_anomaly"]:

        explanations.append(

            "Isolation Forest identified "
            "the transaction behaviour as anomalous "
            "compared with learned transaction patterns."

        )


    if not explanations:

        explanations.append(

            "No significant anomalous behaviour detected."

        )


    return explanations


# ============================================================
# RISK LEVEL
# ============================================================

def get_risk_level(
    risk_score
):

    if risk_score < 30:

        return "LOW"

    elif risk_score <= 70:

        return "MEDIUM"

    else:

        return "HIGH"


# ============================================================
# CONFIDENCE
# ============================================================

def get_confidence(

    final_risk,

    rule_risk,

    anomaly_score

):

    rule_high = (
        rule_risk >= 70
    )

    ml_high = (
        anomaly_score >= 70
    )

    rule_low = (
        rule_risk < 30
    )

    ml_low = (
        anomaly_score < 30
    )


    # Strong agreement

    if (

        rule_high

        and

        ml_high

    ):

        return "Very High"


    if (

        rule_low

        and

        ml_low

    ):

        return "High"


    if final_risk >= 70:

        return "High"


    if final_risk >= 40:

        return "Medium"


    return "Low"


# ============================================================
# RECOMMENDATION
# ============================================================

def get_recommended_action(
    decision
):

    if decision == "Blocked":

        return (

            "Block settlement and escalate "
            "to a fraud or compliance analyst."

        )


    if decision == "Review":

        return (

            "Hold settlement and require "
            "manual approval."

        )


    return (

        "Approve payment automatically "
        "and continue settlement."

    )


# ============================================================
# DECISION
# ============================================================

def make_decision(
    risk_score
):

    if risk_score < 30:

        return "Approved"

    elif risk_score <= 70:

        return "Review"

    else:

        return "Blocked"


# ============================================================
# FINAL RISK
# ============================================================

def calculate_final_risk(

    rule_risk,

    anomaly_score

):

    # 70% rule engine
    # 30% ML anomaly detection

    final_risk = (

        (rule_risk * 0.70)

        +

        (anomaly_score * 0.30)

    )


    return round(

        min(
            final_risk,
            100
        ),

        2

    )


# ============================================================
# SUMMARY
# ============================================================

def generate_summary(

    decision,

    risk_score,

    rule_risk,

    anomaly_score,

    reasons

):

    if decision == "Blocked":

        action = (
            "Payment should be blocked."
        )

    elif decision == "Review":

        action = (
            "Payment requires manual review."
        )

    else:

        action = (
            "Payment can be approved."
        )


    if reasons:

        primary_reason = reasons[0]

    else:

        primary_reason = (
            "No suspicious behaviour detected."
        )


    return (

        f"{action} "

        f"Final risk score is "
        f"{risk_score:.2f}/100. "

        f"Rule risk is "
        f"{rule_risk}/100 and "

        f"anomaly risk is "
        f"{anomaly_score:.2f}/100. "

        f"Primary evidence: "
        f"{primary_reason}."

    )


# ============================================================
# MAIN EVALUATION
# ============================================================

def evaluate_payment(
    payment
):

    # ========================================================
    # DECISION METADATA
    # ========================================================

    decision_id = str(
        uuid.uuid4()
    )


    decision_timestamp = (
        datetime.now(
            timezone.utc
        ).isoformat()
    )


    # ========================================================
    # FEATURE EXTRACTION
    # ========================================================

    features = extract_features(

        payment.amount,

        payment.transaction_history

    )


    # ========================================================
    # RULE ENGINE
    # ========================================================

    rule_result = evaluate_rules(

        payment,

        features

    )


    rule_risk = (
        rule_result["risk_score"]
    )

    reasons = (
        rule_result["reasons"]
    )

    risk_factors = (
        rule_result["risk_factors"]
    )

    rules_triggered = (
        rule_result["rules_triggered"]
    )


    # ========================================================
    # CHECK MODEL
    # ========================================================

    if anomaly_detector is None:

        raise HTTPException(

            status_code=500,

            detail=(

                "Isolation Forest model not found. "

                "Run: python generate_dataset.py "

                "then python train_model.py"

            )

        )


    # ========================================================
    # ANOMALY FEATURES
    # ========================================================

    anomaly_features = build_anomaly_features(

        payment.amount,

        payment.transaction_history

    )


    # ========================================================
    # ISOLATION FOREST
    # ========================================================

    anomaly_result = anomaly_detector.predict(

        anomaly_features

    )


    anomaly_score = (
        anomaly_result["anomaly_score"]
    )


    # ========================================================
    # ANOMALY EXPLANATION
    # ========================================================

    anomaly_explanations = (

        generate_anomaly_explanation(

            payment,

            features,

            anomaly_result

        )

    )


    # ========================================================
    # ADD ANOMALY TO REASONS
    # ========================================================

    if anomaly_result["is_anomaly"]:

        reasons.append(

            "Isolation Forest detected "
            "anomalous transaction behaviour"

        )

        risk_factors[
            "isolation_forest_anomaly"
        ] = anomaly_score


    # ========================================================
    # FINAL RISK
    # ========================================================

    final_risk = calculate_final_risk(

        rule_risk,

        anomaly_score

    )


    # ========================================================
    # DECISION
    # ========================================================

    decision = make_decision(
        final_risk
    )


    # ========================================================
    # RISK LEVEL
    # ========================================================

    risk_level = get_risk_level(
        final_risk
    )


    # ========================================================
    # CONFIDENCE
    # ========================================================

    confidence = get_confidence(

        final_risk,

        rule_risk,

        anomaly_score

    )


    # ========================================================
    # RECOMMENDED ACTION
    # ========================================================

    recommended_action = (

        get_recommended_action(
            decision
        )

    )


    # ========================================================
    # DEFAULT REASON
    # ========================================================

    if not reasons:

        reasons.append(
            "No suspicious behaviour detected"
        )


    # ========================================================
    # SUMMARY
    # ========================================================

    summary = generate_summary(

        decision,

        final_risk,

        rule_risk,

        anomaly_score,

        reasons

    )


    # ========================================================
    # ALGORAND PAYLOAD
    # ========================================================

    algorand_payload = {

        "decision_id":
            decision_id,

        "request_id":
            payment.request_id,

        "timestamp":
            decision_timestamp,

        "wallet":
            payment.wallet,

        "receiver":
            payment.receiver,

        "api":
            payment.api,

        "amount":
            payment.amount,

        "decision":
            decision,

        "risk_score":
            final_risk,

        "rule_risk_score":
            rule_risk,

        "anomaly_score":
            anomaly_score,

        "risk_level":
            risk_level,

        "confidence":
            confidence,

        "reasons":
            reasons,

        "recommended_action":
            recommended_action

    }


    # ========================================================
    # FINAL RESPONSE
    # ========================================================

    return {

        "decision_id":
            decision_id,

        "request_id":
            payment.request_id,

        "decision_timestamp":
            decision_timestamp,

        "decision":
            decision,

        "risk_score":
            final_risk,

        "risk_level":
            risk_level,

        "confidence":
            confidence,

        "rule_risk_score":
            rule_risk,

        "anomaly_score":
            anomaly_score,

        "reasons":
            reasons,

        "summary":
            summary,

        "recommended_action":
            recommended_action,

        "decision_evidence": {

            "rules_triggered":
                rules_triggered,

            "anomaly_detection": {

                "model":
                    "Isolation Forest",

                "status":
                    anomaly_result["status"],

                "is_anomaly":
                    anomaly_result["is_anomaly"],

                "raw_score":
                    anomaly_result["raw_score"],

                "explanations":
                    anomaly_explanations

            },

            "features":
                features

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

        },

        "algorand_payload":
            algorand_payload

    }


# ============================================================
# API ENDPOINT
# ============================================================

@app.post(
    "/evaluate-payment"
)
def evaluate_payment_endpoint(
    payment: PaymentRequest
):

    return evaluate_payment(
        payment
    )


# ============================================================
# HOME / HEALTH
# ============================================================

@app.get("/")
def home():

    return {

        "service":
            "TrustLedger AI Decision Engine",

        "status":
            "online",

        "version":
            "1.0.0",

        "model_loaded":
            anomaly_detector is not None,

        "components": [

            "Rule Engine",

            "Isolation Forest",

            "Risk Fusion",

            "Explainable AI",

            "Decision Evidence",

            "Confidence Engine",

            "Recommendation Engine",

            "Algorand Ready Payload"

        ]

    }