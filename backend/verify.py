import urllib.request
import urllib.parse
import json

BASE_URL = "http://127.0.0.1:8000"

def make_request(url, method="GET", data=None):
    req_url = f"{BASE_URL}{url}"
    req_data = None
    if data:
        req_data = json.dumps(data).encode("utf-8")
        
    req = urllib.request.Request(req_url, data=req_data, method=method)
    req.add_header("Content-Type", "application/json")
    
    try:
        with urllib.request.urlopen(req) as response:
            return json.loads(response.read().decode("utf-8"))
    except Exception as e:
        print(f"Request to {url} failed: {e}")
        return None

def test_full_flow():
    print("--- Starting MediPick API Verification Tests ---")
    
    # 1. Health check
    health = make_request("/health")
    if not health or health.get("status") != "healthy":
        print("[FAIL] Health check failed. Is the API server running?")
        return
    print("[SUCCESS] Health check passed!")

    # 2. Get medicines
    medicines = make_request("/medicines")
    if not medicines or len(medicines) == 0:
        print("[FAIL] Failed to fetch seeded medicines.")
        return
    print(f"[SUCCESS] Successfully fetched {len(medicines)} medicines.")
    
    target_med = medicines[0]
    med_id = target_med["id"]
    initial_stock = target_med["stock"]
    print(f"   Target Medicine: {target_med['name']} | Initial Stock: {initial_stock} | Price: ${target_med['price']}")

    # 3. Create a pickup reservation
    pickup_payload = {
        "medicine_id": med_id,
        "patient_name": "Test Patient",
        "quantity": 2,
        "pickup_time": "Today 2-4 PM"
    }
    pickup = make_request("/pickups", method="POST", data=pickup_payload)
    if not pickup or pickup.get("status") != "PENDING":
        print("[FAIL] Failed to create pickup reservation.")
        return
    pickup_id = pickup["id"]
    print(f"[SUCCESS] Created PENDING pickup reservation #{pickup_id} for 2 units.")

    # 4. Verify stock was decremented
    updated_med = make_request(f"/medicines/{med_id}")
    if not updated_med or updated_med["stock"] != initial_stock - 2:
        print("[FAIL] Stock was NOT correctly decremented after reservation.")
        return
    print(f"[SUCCESS] Stock successfully decremented: {initial_stock} -> {updated_med['stock']}")

    # 5. Complete the pickup
    completed_pickup = make_request(f"/pickups/{pickup_id}/status?status=COMPLETED", method="PUT")
    if not completed_pickup or completed_pickup.get("status") != "COMPLETED":
        print("[FAIL] Failed to transition pickup status to COMPLETED.")
        return
    print("[SUCCESS] Pickup reservation successfully completed (DISPENSED).")

    # 6. Verify stock remains at new value
    final_med = make_request(f"/medicines/{med_id}")
    if not final_med or final_med["stock"] != initial_stock - 2:
        print("[FAIL] Stock changed incorrectly after completion.")
        return
    print(f"[SUCCESS] Final stock verified: {final_med['stock']}")
    
    print("\nALL TESTS PASSED SUCCESSFULLY! The backend business logic is fully verified.")

if __name__ == "__main__":
    test_full_flow()
