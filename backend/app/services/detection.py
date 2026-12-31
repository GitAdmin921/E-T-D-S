def inspect_readings(readings: dict) -> list[dict]:
    """Conservative event rules for telemetry supplied by a compatible meter.

    These are configurable starter rules, not a certified theft classifier.
    A positive theft_detected/tamper flag must come from validated device logic.
    """
    events = []
    current = readings.get("current", {}).get("value")
    voltage = readings.get("voltage", {}).get("value")
    theft_flag = readings.get("theft_detected", {}).get("value")
    tamper_flag = readings.get("tamper", {}).get("value")

    if theft_flag is not None and theft_flag >= 1:
        events.append(dict(category="theft_suspected", severity="critical",
            title="Possible theft event reported",
            description="The registered meter reported its theft_detected flag. Verify the event through an authorized inspection."))
    if tamper_flag is not None and tamper_flag >= 1:
        events.append(dict(category="tamper_event", severity="critical",
            title="Meter tamper event reported",
            description="The registered meter reported a tamper flag. Verify the meter and sensor status."))
    if current is not None and current < 0:
        events.append(dict(category="sensor_anomaly", severity="warning",
            title="Unexpected current reading",
            description="Negative current received. Verify sensor orientation and calibration."))
    if current is not None and current > 20:
        events.append(dict(category="abnormal_current", severity="critical",
            title="High current reading",
            description=f"{current} A exceeded the starter threshold of 20 A. Verify safely."))
    if voltage is not None and (voltage < 200 or voltage > 250):
        events.append(dict(category="voltage_event", severity="warning",
            title="Voltage outside starter range",
            description=f"{voltage} V is outside the starter 200–250 V range. Verify calibration."))
    return events
