import sqlite3

def display_database():
    conn = sqlite3.connect("medipick.db")
    cursor = conn.cursor()
    
    print("=== MEDICINES TABLE ===")
    cursor.execute("SELECT id, name, category, dosage, price, stock FROM medicines")
    meds = cursor.fetchall()
    print(f"{'ID':<4} | {'Name':<15} | {'Category':<15} | {'Dosage':<8} | {'Price':<6} | {'Stock':<5}")
    print("-" * 65)
    for med in meds:
        print(f"{med[0]:<4} | {med[1]:<15} | {med[2]:<15} | {med[3]:<8} | ${med[4]:<5.2f} | {med[5]:<5}")
        
    print("\n=== PICKUPS TABLE ===")
    cursor.execute("SELECT id, patient_name, medicine_id, quantity, pickup_time, status FROM pickups")
    pickups = cursor.fetchall()
    if not pickups:
        print("No pickup reservations in database.")
    else:
        print(f"{'ID':<4} | {'Patient Name':<15} | {'Med ID':<6} | {'Qty':<4} | {'Time Window':<15} | {'Status':<10}")
        print("-" * 65)
        for p in pickups:
            print(f"{p[0]:<4} | {p[1]:<15} | {p[2]:<6} | {p[3]:<4} | {p[4]:<15} | {p[5]:<10}")
            
    conn.close()

if __name__ == "__main__":
    display_database()
