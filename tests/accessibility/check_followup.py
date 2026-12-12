import os
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=os.getenv("CHROME"))
    page = browser.new_page(viewport={"width": 320, "height": 568})
    page.set_default_timeout(3500)
    errors = []
    page.on("pageerror", lambda error: errors.append(error))
    url = Path("index.html").resolve().as_uri()

    def open_screen(route, heading, query=""):
        page.goto(f"{url}?case={route}&{query}#{route}")
        expect(page.get_by_role("heading", name=heading, exact=True)).to_be_visible()
        assert page.evaluate("document.body.scrollWidth <= window.innerWidth"), route

    def capture(name):
        page.evaluate("document.fonts.ready")
        page.screenshot(path=f"../../docs/accessibility/{name}.png")

    open_screen("PermissionCheck", "Camera and microphone")
    page.get_by_role("button", name="Allow camera").click()
    page.get_by_role("button", name="Allow microphone").click()
    expect(page.get_by_text("Camera allowed", exact=True)).to_be_visible()
    expect(page.get_by_text("Microphone not allowed", exact=True)).to_be_visible()
    capture("fast-access-320")
    page.get_by_role("button", name="Continue without access").click()
    assert page.evaluate("window.step") == "face"
    print("PASS FAST permission labels, approval, denial and continuation")

    open_screen("Result", "Check results")
    expect(page.get_by_text("Inconclusive", exact=False)).to_be_visible()
    expect(page.get_by_text("Not completed", exact=True)).to_have_count(2)
    page.get_by_role("button", name="Call 911").click()
    assert page.evaluate("window.dialed && !window.locationRequested")
    open_screen("Result", "Possible stroke signs", "flagged")
    dial_button = page.get_by_role("button", name="Call 911")
    assert dial_button.bounding_box()["y"] < page.get_by_text("Face", exact=True).bounding_box()["y"]
    capture("fast-result-320")
    page.get_by_role("button", name="View dispatcher script").click()
    expect(page.get_by_text("Synthetic dispatcher script")).to_be_visible()
    assert page.evaluate("window.locationRequested && !window.dialed")
    open_screen("Result", "Practice Complete", "practice&flagged")
    expect(page.get_by_role("button", name="Call 911")).to_have_count(0)
    print("PASS FAST outcome copy, call without location, script and practice isolation")

    open_screen("ProgressDashboard", "Conversation activity")
    expect(page.get_by_text("72%", exact=True)).to_be_visible()
    expect(page.get_by_text("Average confidence in suggested words", exact=True)).to_be_visible()
    capture("conversation-activity-320")
    open_screen("ProgressDashboard", "Conversation activity", "empty")
    expect(page.get_by_text("0%", exact=True)).to_have_count(0)
    open_screen("SessionDetail", "Suggested message")
    expect(page.get_by_text("when I get home?", exact=False)).to_be_visible()
    open_screen("MultiOption", "Other suggestions")
    expect(page.get_by_text("when I get home?", exact=False)).to_be_visible()
    expect(page.get_by_role("button")).to_have_count(0)
    print("PASS conversation activity, empty state, full suggestions and review-only semantics")

    for route, heading in [
        ("CaregiverDashboard", "Caregiver overview"),
        ("PatientProfileSetup", "Patient profile"),
        ("SessionHistory", "No sessions yet"),
        ("PracticeMode", "Practice Mode"),
        ("Disclaimer", "Important Disclaimer"),
        ("FaceCheck", "Face Check"),
        ("ArmCheck", "Arm Check"),
        ("SpeechCheck", "Speech Check"),
        ("Calibration", "Step 1: Neutral Face"),
        ("Exercise", "Open Vowel"),
    ]:
        open_screen(route, heading, "empty")
        print("PASS narrow", route)

    page.get_by_role("button", name="Start Exercise").click()
    expect(page.get_by_role("button", name="Finish")).to_be_in_viewport()
    capture("exercise-finish-320")
    for route, visible in [
        ("Dashboard", "Quick actions"),
        ("VoiceBridgeHome", "Start Talk"),
        ("FastHome", "FAST Check"),
        ("SelfiHome", "Set up camera again"),
        ("VoiceCloneSetup", "Voice Clone"),
        ("Login", "AphaSay"),
        ("Talk", "Record your voice"),
        ("CheckFlow", "Exit check"),
        ("Placeholder", "Screen unavailable"),
    ]:
        page.goto(f"{url}?case={route}#{route}")
        expect(page.get_by_text(visible, exact=True).first).to_be_visible()
        assert page.evaluate("document.body.scrollWidth <= window.innerWidth"), route
        print("PASS narrow", route)

    page.goto(f"{url}?case=Settings#Settings")
    expect(page.get_by_role("switch", name="Comfort mode")).to_be_visible()
    expect(page.get_by_role("button", name="Patient profile", exact=False)).to_have_count(1)
    expect(page.get_by_role("button", name="Sign in", exact=True)).to_have_count(1)
    settings = page.get_by_role("heading", name="Display", exact=True)
    settings.scroll_into_view_if_needed()
    capture("settings-display-320")
    print("PASS Settings named switches and single profile action")

    page.goto(f"{url}?case=QuickPhrases#QuickPhrases")
    page.get_by_role("button", name="+ Add phrase").click()
    expect(page.get_by_role("button", name="Save phrase")).to_be_disabled()
    expect(page.get_by_label("Phrase", exact=True)).to_be_visible()
    capture("phrase-editor-320")
    page.get_by_role("button", name="Cancel").click()
    expect(page.get_by_role("button", name="+ Add phrase")).to_be_visible()
    print("PASS communication board and inline phrase editor")
    assert not errors, errors
    browser.close()
