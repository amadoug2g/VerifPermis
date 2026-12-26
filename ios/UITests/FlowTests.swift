import XCTest

/// Walks the whole app the way a person would, with a throwaway progress file.
@MainActor
final class FlowTests: XCTestCase {
    override func setUp() async throws {
        continueAfterFailure = false
    }

    private func launch(_ arguments: [String]) -> XCUIApplication {
        let app = XCUIApplication()
        app.launchArguments = ["-uiTest", "-today", "2026-03-10", "-AppleLanguages", "(fr)", "-AppleLocale", "fr_FR"] + arguments
        app.launch()
        return app
    }

    private func element(_ app: XCUIApplication, _ id: String) -> XCUIElement {
        app.descendants(matching: .any)[id].firstMatch
    }

    private func press(_ app: XCUIApplication, _ id: String, file: StaticString = #filePath, line: UInt = #line) {
        let button = app.buttons[id].firstMatch
        XCTAssertTrue(button.waitForExistence(timeout: 10), "no button \(id)", file: file, line: line)
        button.tap()
    }

    /// For the buttons of the bottom bar, which never need scrolling into view. A new question
    /// fades in over the old one, and a tap sent before the screen is ready can be lost.
    private func pressWhenReady(_ app: XCUIApplication, _ id: String, file: StaticString = #filePath, line: UInt = #line) {
        let button = app.buttons[id].firstMatch
        XCTAssertTrue(button.waitForExistence(timeout: 10), "no button \(id)", file: file, line: line)
        XCTAssertTrue(button.wait(for: \.isHittable, toEqual: true, timeout: 10), "\(id) cannot be tapped", file: file, line: line)
        button.tap()
    }

    /// Answers whatever is on screen until the result shows.
    private func finishSession(_ app: XCUIApplication) {
        // A review holds up to ten questions, and each miss comes back once.
        for _ in 0..<24 {
            if app.buttons["home"].firstMatch.waitForExistence(timeout: 1) { return }
            let parts = app.buttons.matching(NSPredicate(format: "identifier BEGINSWITH 'part-'"))
            if app.buttons["next"].exists {
                // Already answered.
            } else if parts.firstMatch.exists {
                parts.element(boundBy: 0).tap()
                if element(app, "wrong").waitForExistence(timeout: 1) { parts.element(boundBy: 1).tap() }
            } else if app.buttons["choice-0"].exists {
                app.buttons["choice-0"].tap()
            } else {
                pressWhenReady(app, "have-answer")
                let first = app.buttons["point-0"]
                XCTAssertTrue(first.waitForExistence(timeout: 5))
                var i = 0
                while app.buttons["point-\(i)"].exists { app.buttons["point-\(i)"].tap(); i += 1 }
                pressWhenReady(app, "validate")
            }
            pressWhenReady(app, "next")
            // The old question has left the screen before anything else is tapped.
            XCTAssertTrue(app.buttons["next"].waitForNonExistence(timeout: 10), "the question did not change")
        }
        XCTFail("the session never ended")
    }

    func testFirstLaunchExamAndResult() {
        let app = launch(["-seed", "new"])
        press(app, "start")
        press(app, "launch")
        XCTAssertTrue(element(app, "scenario-number").waitForExistence(timeout: 10))
        // A new user who waits is given no hint: nothing about the answer appears by itself.
        Thread.sleep(forTimeInterval: 6)
        XCTAssertFalse(element(app, "wrong").exists)
        XCTAssertFalse(element(app, "verdict").exists)
        finishSession(app)
        XCTAssertTrue(element(app, "score").exists)
        press(app, "home")
        XCTAssertTrue(app.buttons["launch"].waitForExistence(timeout: 5))
    }

    func testLeavingAndComingBackResumesTheSameQuestion() {
        let app = launch(["-seed", "fresh", "-screen", "exam-write"])
        let editor = app.textViews["editor"]
        XCTAssertTrue(editor.waitForExistence(timeout: 10))
        let question = element(app, "ask").label
        let written = editor.value as? String
        XCUIDevice.shared.press(.home)
        app.terminate()

        let again = launch(["-keep"])
        XCTAssertTrue(again.textViews["editor"].waitForExistence(timeout: 10))
        XCTAssertEqual(element(again, "ask").label, question)
        XCTAssertEqual(again.textViews["editor"].value as? String, written)
        press(again, "stop")
        press(again, "resume")
        XCTAssertEqual(element(again, "ask").label, question)
        press(again, "stop")
        press(again, "abandon")
        XCTAssertTrue(again.buttons["launch"].waitForExistence(timeout: 5))
    }

    func testReviewHundredAndSettings() {
        let app = launch(["-seed", "mid"])
        press(app, "readiness")
        press(app, "Compris")
        press(app, "review")
        finishSession(app)
        press(app, "home")

        press(app, "hundred")
        press(app, "cell-01")
        press(app, "reveal")
        XCTAssertTrue(element(app, "answer").waitForExistence(timeout: 5))
        press(app, "reader-next")
        press(app, "reveal")
        app.navigationBars.buttons.element(boundBy: 0).tap()
        press(app, "close")

        press(app, "settings")
        press(app, "sources")
        app.navigationBars.buttons.element(boundBy: 0).tap()
        app.swipeUp()
        press(app, "reset")
        press(app, "Effacer ma progression")
        XCTAssertTrue(app.buttons["launch"].waitForExistence(timeout: 5))
    }

    /// Layout rules a machine can check: the two ends of the range stay on one line, side by side.
    func testLayoutAudit() {
        for size in ["UICTContentSizeCategoryL", "UICTContentSizeCategoryAccessibilityXL"] {
            let app = launch(["-seed", "mid", "-screen", "hundred", "-still", "-UIPreferredContentSizeCategoryName", size])
            let from = app.buttons["range-from"], to = app.buttons["range-to"]
            XCTAssertTrue(from.waitForExistence(timeout: 10))
            for _ in 0..<12 where !to.isHittable { app.swipeUp() }
            XCTAssertEqual(from.frame.height, to.frame.height, accuracy: 1, size)
            XCTAssertEqual(from.frame.midY, to.frame.midY, accuracy: 1, size)
            // Two digits on one line are wider than they are tall, give or take the padding.
            for field in [from, to] {
                XCTAssertLessThan(field.frame.height, 70, "range wraps at \(size)")
                XCTAssertGreaterThanOrEqual(field.frame.width, field.frame.height, "range wraps at \(size)")
            }
            app.terminate()
        }
    }

    /// The name under the icon, kept as a picture to check by eye that it is not cut.
    func testNameUnderTheIcon() {
        let app = launch(["-seed", "fresh"])
        XCTAssertTrue(app.buttons["launch"].waitForExistence(timeout: 10))
        XCUIDevice.shared.press(.home)
        let springboard = XCUIApplication(bundleIdentifier: "com.apple.springboard")
        let icon = springboard.icons["100 Vérifs"]
        XCTAssertTrue(icon.waitForExistence(timeout: 10))
        for _ in 0..<4 where !icon.isHittable { springboard.swipeLeft() }
        Thread.sleep(forTimeInterval: 1)
        let shot = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        shot.name = "home-screen-icon"
        shot.lifetime = .keepAlways
        add(shot)
    }

    func testReportAQuestionWithNoMailAccount() {
        let app = launch(["-seed", "mid", "-screen", "exam-tap", "-still"])
        // Not while the question is open.
        XCTAssertTrue(element(app, "ask").waitForExistence(timeout: 10))
        XCTAssertFalse(app.buttons["report"].exists)
        app.terminate()

        for screen in ["exam-tap-right", "exam-choice-right", "exam-verdict", "reader-answer"] {
            let app = launch(["-seed", "mid", "-screen", screen, "-still"])
            let report = app.buttons["report"]
            XCTAssertTrue(report.waitForExistence(timeout: 10), screen)
            for _ in 0..<6 where !report.isHittable { app.swipeUp() }
            report.tap()
            XCTAssertTrue(element(app, "mail-by-hand").waitForExistence(timeout: 5), screen)
            press(app, "copy-message")
            XCTAssertTrue(app.buttons["Message copié"].waitForExistence(timeout: 5))
            press(app, "close-mail")
            XCTAssertTrue(report.waitForExistence(timeout: 5))
            app.terminate()
        }
    }

    func testResultAfterTheExam() {
        let app = launch(["-seed", "past", "-still"])
        XCTAssertTrue(element(app, "result-card").waitForExistence(timeout: 10))
        // The card blocks nothing.
        XCTAssertTrue(app.buttons["launch"].exists)
        press(app, "score-2")
        XCTAssertTrue(element(app, "result-score").waitForExistence(timeout: 5))
        press(app, "send-result")
        XCTAssertTrue(element(app, "mail-by-hand").waitForExistence(timeout: 5))
        press(app, "close-mail")
        press(app, "close-result")
        XCTAssertTrue(element(app, "result-card").waitForNonExistence(timeout: 5))
        press(app, "settings")
        press(app, "my-result")
        press(app, "change-result")
        press(app, "score-3")
        XCTAssertTrue(app.staticTexts["3 sur 3"].waitForExistence(timeout: 5))
    }

    func testExamPostponedOrNeverAsked() {
        var app = launch(["-seed", "past", "-still"])
        press(app, "postponed")
        press(app, "save-date")
        XCTAssertTrue(element(app, "result-card").waitForNonExistence(timeout: 5))
        app.terminate()

        app = launch(["-seed", "past", "-still"])
        press(app, "never-ask")
        XCTAssertTrue(element(app, "result-card").waitForNonExistence(timeout: 5))
        app.terminate()
        app = launch(["-keep", "-still"])
        XCTAssertTrue(app.buttons["launch"].waitForExistence(timeout: 10))
        XCTAssertFalse(element(app, "result-card").exists)
    }

    /// Apple's own audit of what is on screen. Findings are written to the log for reading.
    func testAccessibilityAudit() throws {
        for screen in ["home", "exam-tap", "exam-compare", "settings", "score-2"] {
            let app = launch(["-seed", "mid", "-screen", screen, "-still"])
            _ = app.buttons.firstMatch.waitForExistence(timeout: 10)
            try app.performAccessibilityAudit { issue in
                print("AUDIT \(screen): \(issue.compactDescription) | \(issue.element?.debugDescription.prefix(160) ?? "")")
                return true
            }
            app.terminate()
        }
    }
}
