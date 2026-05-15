"""
NEXUS-X Cybersecurity Engine — Attack simulation, IDS, encryption.
"""
import uuid, random, hashlib, base64, json, time
from datetime import datetime
from typing import Dict, List, Optional
from cryptography.fernet import Fernet
from cryptography.hazmat.primitives.asymmetric import rsa, padding
from cryptography.hazmat.primitives import hashes, serialization


class SecurityEngine:
    def __init__(self):
        self.attacks: List[dict] = []
        self.ids_alerts: List[dict] = []
        self.fernet_key = Fernet.generate_key()
        self.fernet = Fernet(self.fernet_key)
        self._rsa_private = rsa.generate_private_key(public_exponent=65537, key_size=2048)
        self._rsa_public = self._rsa_private.public_key()

    def launch_ddos(self, target_id: str, source_id: Optional[str]=None, intensity: float=0.5):
        attack = {"id":str(uuid.uuid4()),"attack_type":"ddos","source_node":source_id or "external",
            "target_node":target_id,"severity":self._severity(intensity),"status":"active",
            "details":json.dumps({"packets_per_sec":int(intensity*100000),"protocol":"UDP_FLOOD"}),
            "timestamp":datetime.utcnow().isoformat()}
        self.attacks.append(attack)
        self._generate_alert("DDoS Attack Detected", target_id, source_id, intensity)
        return attack

    def launch_malware(self, target_id: str, source_id: Optional[str]=None, intensity: float=0.5):
        attack = {"id":str(uuid.uuid4()),"attack_type":"malware","source_node":source_id or "unknown",
            "target_node":target_id,"severity":self._severity(intensity),"status":"active",
            "details":json.dumps({"malware_type":"worm","propagation_rate":intensity}),
            "timestamp":datetime.utcnow().isoformat()}
        self.attacks.append(attack)
        self._generate_alert("Malware Propagation Detected", target_id, source_id, intensity)
        return attack

    def launch_intrusion(self, target_id: str, source_id: Optional[str]=None, intensity: float=0.5):
        attack = {"id":str(uuid.uuid4()),"attack_type":"intrusion","source_node":source_id or "unknown",
            "target_node":target_id,"severity":self._severity(intensity),"status":"active",
            "details":json.dumps({"method":"brute_force","attempts":int(intensity*10000)}),
            "timestamp":datetime.utcnow().isoformat()}
        self.attacks.append(attack)
        self._generate_alert("Intrusion Attempt Detected", target_id, source_id, intensity)
        return attack

    def launch_packet_flood(self, target_id: str, source_id: Optional[str]=None, intensity: float=0.5):
        attack = {"id":str(uuid.uuid4()),"attack_type":"packet_flood","source_node":source_id or "external",
            "target_node":target_id,"severity":self._severity(intensity),"status":"active",
            "details":json.dumps({"flood_type":"SYN","rate":int(intensity*50000)}),
            "timestamp":datetime.utcnow().isoformat()}
        self.attacks.append(attack)
        self._generate_alert("Packet Flood Detected", target_id, source_id, intensity)
        return attack

    def mitigate_attack(self, attack_id: str):
        for a in self.attacks:
            if a["id"] == attack_id:
                a["status"] = "mitigated"
                return a
        return None

    def get_active_attacks(self):
        return [a for a in self.attacks if a["status"] == "active"]

    def encrypt_aes(self, plaintext: str):
        ct = self.fernet.encrypt(plaintext.encode()).decode()
        return {"ciphertext":ct,"algorithm":"AES-256","key_info":"Fernet symmetric key"}

    def decrypt_aes(self, ciphertext: str):
        try:
            pt = self.fernet.decrypt(ciphertext.encode()).decode()
            return {"plaintext":pt,"success":True}
        except Exception as e:
            return {"plaintext":"","success":False,"error":str(e)}

    def encrypt_rsa(self, plaintext: str):
        ct = self._rsa_public.encrypt(plaintext.encode(),
            padding.OAEP(mgf=padding.MGF1(algorithm=hashes.SHA256()),algorithm=hashes.SHA256(),label=None))
        return {"ciphertext":base64.b64encode(ct).decode(),"algorithm":"RSA-2048","key_info":"2048-bit RSA"}

    def decrypt_rsa(self, ciphertext_b64: str):
        try:
            ct = base64.b64decode(ciphertext_b64)
            pt = self._rsa_private.decrypt(ct,
                padding.OAEP(mgf=padding.MGF1(algorithm=hashes.SHA256()),algorithm=hashes.SHA256(),label=None))
            return {"plaintext":pt.decode(),"success":True}
        except Exception as e:
            return {"plaintext":"","success":False,"error":str(e)}

    def _severity(self, intensity: float):
        if intensity >= 0.8: return "critical"
        if intensity >= 0.6: return "high"
        if intensity >= 0.3: return "medium"
        return "low"

    def _generate_alert(self, msg, target, source, intensity):
        self.ids_alerts.append({"alert_type":"intrusion_detection","severity":self._severity(intensity),
            "source":source,"target":target,"confidence":round(random.uniform(0.7,0.99),2),
            "message":msg,"timestamp":datetime.utcnow().isoformat()})

security_engine = SecurityEngine()
