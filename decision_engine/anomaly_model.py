import numpy as np

from sklearn.ensemble import IsolationForest


class AnomalyDetector:

    def __init__(self):

        self.model = IsolationForest(

            n_estimators=200,

            contamination="auto",

            random_state=42,

            n_jobs=-1

        )

        self.is_trained = False

        self.min_score = None

        self.max_score = None


    # ========================================================
    # TRAIN
    # ========================================================

    def train(
        self,
        historical_features
    ):

        X = np.array(

            historical_features,

            dtype=float

        )


        if len(X) < 20:

            raise ValueError(
                "At least 20 training records "
                "are required."
            )


        # ----------------------------------------------------
        # Train
        # ----------------------------------------------------

        self.model.fit(X)


        # ----------------------------------------------------
        # Raw Isolation Forest scores
        # ----------------------------------------------------

        scores = (
            self.model.decision_function(X)
        )


        self.min_score = float(
            np.min(scores)
        )

        self.max_score = float(
            np.max(scores)
        )


        self.is_trained = True


    # ========================================================
    # PREDICT
    # ========================================================

    def predict(
        self,
        features
    ):

        if not self.is_trained:

            raise ValueError(
                "Isolation Forest model "
                "has not been trained."
            )


        X = np.array(

            features,

            dtype=float

        ).reshape(
            1, -1
        )


        # ----------------------------------------------------
        # Prediction
        # ----------------------------------------------------

        prediction = self.model.predict(X)[0]


        # ----------------------------------------------------
        # Raw score
        # ----------------------------------------------------

        raw_score = float(

            self.model.decision_function(X)[0]

        )


        # ----------------------------------------------------
        # Convert to 0-100 anomaly score
        #
        # Higher = more anomalous
        # ----------------------------------------------------

        if self.max_score == self.min_score:

            anomaly_score = 0.0

        else:

            anomaly_score = (

                (

                    self.max_score
                    -
                    raw_score

                )

                /

                (

                    self.max_score
                    -
                    self.min_score

                )

            ) * 100


        anomaly_score = max(

            0.0,

            min(
                100.0,
                anomaly_score
            )

        )


        # ----------------------------------------------------
        # IMPORTANT:
        #
        # Convert numpy.bool_ → Python bool
        #
        # This prevents the FastAPI 500 error you had.
        # ----------------------------------------------------

        is_anomaly = bool(
            prediction == -1
        )


        return {

            "is_anomaly":
                is_anomaly,

            "anomaly_score":
                round(
                    float(anomaly_score),
                    2
                ),

            "raw_score":
                round(
                    float(raw_score),
                    4
                ),

            "status":

                "ANOMALY"

                if is_anomaly

                else

                "NORMAL"

        }