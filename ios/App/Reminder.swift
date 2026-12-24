import Foundation
import UserNotifications

/// One quiet notification a day, only if asked for.
enum Reminder {
    static let id = "daily"

    /// Asks for permission the first time. False if the person said no.
    static func schedule(minute: Int) async -> Bool {
        let center = UNUserNotificationCenter.current()
        guard (try? await center.requestAuthorization(options: [.alert, .sound])) == true else { return false }
        let content = UNMutableNotificationContent()
        content.title = "Trois points"
        content.body = "Quelques minutes au compteur, et tu avances vers tes trois points."
        content.sound = .default
        let when = DateComponents(hour: minute / 60, minute: minute % 60)
        let request = UNNotificationRequest(identifier: id, content: content, trigger: UNCalendarNotificationTrigger(dateMatching: when, repeats: true))
        center.removePendingNotificationRequests(withIdentifiers: [id])
        return (try? await center.add(request)) != nil
    }

    static func cancel() {
        UNUserNotificationCenter.current().removePendingNotificationRequests(withIdentifiers: [id])
    }
}
