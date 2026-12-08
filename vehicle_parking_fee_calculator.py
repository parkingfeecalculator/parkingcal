"""Vehicle Parking Fee Calculator - simple command-line Python version."""

from datetime import datetime, timedelta
from math import ceil


def main():
    print("\nVEHICLE PARKING FEE CALCULATOR")
    vehicle = input("Vehicle or plate number (optional): ").strip() or "Not provided"
    try:
        entry_text = input("Entry time (HH:MM, 24-hour): ").strip()
        exit_text = input("Exit time (HH:MM, 24-hour): ").strip()
        entry = datetime.strptime(entry_text, "%H:%M")
        exit_time = datetime.strptime(exit_text, "%H:%M")
        if exit_time < entry:
            exit_time += timedelta(days=1)
        duration_minutes = int((exit_time - entry).total_seconds() // 60)
        if duration_minutes == 0:
            raise ValueError("Entry and exit times cannot be the same.")
        first_rate = float(input("Rate for first started hour (default 40): PHP ") or "40")
        extra_rate = float(input("Rate for each additional started hour (default 20): PHP ") or "20")
        if first_rate < 0 or extra_rate < 0:
            raise ValueError("Rates must be zero or more.")
    except ValueError as error:
        print(f"Invalid information: {error}")
        return

    hours = ceil(duration_minutes / 60)
    fee = first_rate + max(0, hours - 1) * extra_rate
    whole_hours, minutes = divmod(duration_minutes, 60)
    duration = f"{whole_hours} hr" + (f" {minutes} min" if minutes else "")
    print("\nPARKING ESTIMATE")
    print(f"Vehicle: {vehicle}")
    print(f"Duration: {duration}")
    print(f"Billable hours: {hours}")
    print(f"Estimated fee: PHP {fee:,.2f}")
    print("Rule: started hours are rounded up; the first and additional hours use the entered rates.")


if __name__ == "__main__":
    main()
