import ActivityKit
import Foundation

/// Geteilt zwischen App und Live-Activity: was auf dem Sperrbildschirm steht.
struct PofAttributes: ActivityAttributes {
    struct ContentState: Codable, Hashable {
        var text: String      // was Claude gerade tut
        var active: Bool      // true = arbeitet, false = pausiert
        var since: Date       // Beginn bzw. letzte Meldung
    }
    var name: String
}
