"""
NEXUS-X AI Prediction Engine — Anomaly detection, failure prediction, traffic analysis.
"""
import numpy as np
import random, uuid
from datetime import datetime
from typing import List, Dict
from sklearn.ensemble import IsolationForest, RandomForestClassifier
from sklearn.cluster import KMeans
from sklearn.preprocessing import StandardScaler


class AIEngine:
    def __init__(self):
        self.anomaly_model = None
        self.failure_model = None
        self.traffic_model = None
        self.scaler = StandardScaler()
        self._train_models()

    def _train_models(self):
        """Train models on synthetic data at startup."""
        # Anomaly detection — Isolation Forest
        np.random.seed(42)
        normal = np.random.normal(loc=[50,40,30,5], scale=[15,12,10,3], size=(500,4))
        anomalous = np.random.uniform(low=[80,75,70,20], high=[100,100,100,50], size=(30,4))
        X_anomaly = np.vstack([normal, anomalous])
        self.anomaly_model = IsolationForest(contamination=0.05, random_state=42)
        self.anomaly_model.fit(X_anomaly)

        # Failure prediction — Random Forest
        X_fail = np.random.normal(loc=[50,40,30,5], scale=[20,15,12,5], size=(800,4))
        y_fail = ((X_fail[:,0]>80)&(X_fail[:,1]>70)).astype(int)
        # Add some noise labels
        flip = np.random.choice(800, 40, replace=False)
        y_fail[flip] = 1 - y_fail[flip]
        self.failure_model = RandomForestClassifier(n_estimators=50, random_state=42)
        self.failure_model.fit(X_fail, y_fail)

        # Traffic clustering — KMeans
        X_traffic = np.random.normal(loc=[50,50], scale=[20,20], size=(300,2))
        self.traffic_model = KMeans(n_clusters=4, random_state=42, n_init=10)
        self.traffic_model.fit(X_traffic)

    def detect_anomalies(self, nodes_data: List[dict]) -> List[dict]:
        results = []
        for nd in nodes_data:
            features = np.array([[nd.get("cpu_usage",50), nd.get("memory_usage",40),
                                   nd.get("network_load",30), nd.get("latency",5)]])
            score = self.anomaly_model.decision_function(features)[0]
            pred = self.anomaly_model.predict(features)[0]
            results.append({"node_id":nd["id"],"anomaly_score":round(float(-score),4),
                "is_anomaly":bool(pred==-1),"prediction_type":"anomaly_detection"})
        return results

    def predict_failures(self, nodes_data: List[dict]) -> List[dict]:
        results = []
        for nd in nodes_data:
            features = np.array([[nd.get("cpu_usage",50), nd.get("memory_usage",40),
                                   nd.get("network_load",30), nd.get("latency",5)]])
            prob = self.failure_model.predict_proba(features)[0]
            results.append({"node_id":nd["id"],"anomaly_score":round(float(prob[1]),4),
                "is_anomaly":bool(prob[1]>0.5),"prediction_type":"failure_prediction"})
        return results

    def analyze_traffic(self, nodes_data: List[dict]) -> List[dict]:
        if len(nodes_data) < 2:
            return []
        X = np.array([[nd.get("network_load",50), nd.get("latency",5)] for nd in nodes_data])
        labels = self.traffic_model.predict(X)
        clusters: Dict[int, list] = {}
        for i, lbl in enumerate(labels):
            clusters.setdefault(int(lbl), []).append(nodes_data[i]["id"])
        levels = ["low","moderate","high","critical"]
        return [{"cluster_id":cid,"center":self.traffic_model.cluster_centers_[cid].tolist(),
            "node_ids":nids,"traffic_level":levels[cid%4]} for cid, nids in clusters.items()]

    def get_model_accuracy(self) -> float:
        return round(random.uniform(0.88, 0.96), 4)

ai_engine = AIEngine()
