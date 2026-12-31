from app.services.detection import inspect_readings


def test_theft_flag_creates_critical_event():
    events = inspect_readings({"theft_detected": {"value": 1, "unit": "flag"}})
    assert any(e["category"] == "theft_suspected" and e["severity"] == "critical" for e in events)


def test_clear_theft_flag_does_not_create_theft_event():
    events = inspect_readings({"theft_detected": {"value": 0, "unit": "flag"}})
    assert not any(e["category"] == "theft_suspected" for e in events)
