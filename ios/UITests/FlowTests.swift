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
                press(app, "have-answer")
                let first = app.buttons["point-0"]
                XCTAssertTrue(first.waitForExistence(timeout: 5))
                var i = 0
                while app.buttons["point-\(i)"].exists { app.buttons["point-\(i)"].tap(); i += 1 }
                press(app, "validate")
            }
            press(app, "next")
        }
        XCTFail("the session never ended")
    }

    func testFirstLaunchExamAndResult() {
        let app = launch(["-seed", "new"])
        press(app, "start")
        press(app, "launch")
        XCTAssertTrue(element(app, "scenario-number").waitForExistence(timeout: 10))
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

    /// Apple's own audit of what is on screen. Findings are written to the log for reading.
    func testAccessibilityAudit() throws {
        for screen in ["home", "exam-tap", "exam-compare", "settings"] {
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
