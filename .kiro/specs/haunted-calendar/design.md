# Last Bell design

Kiro proposed the fictional source cards and pure decision module. It later supplied code for a structured choice result with an explicit guard action. It identified the third-record conflict when two equally recent cards agreed and a third disagreed, and supplied a six-permutation regression test. The implemented module checks every active official card at the latest effective start time. If all those cards agree, any of them is a correct choice.

The app is local and dependency-free. Notice and guard buttons work by keyboard. After a correct choice, the next action receives focus and the completed choice stays visible. A live region announces feedback. The three-watch score counts only the first answer in each watch.

The Fog shift uses its own notice deck and the same resolver. The feedback distinguishes conflicting records from expired records. Kiro supplied the Fog deck and a regression for the clarification immediately before and at midnight. The project save hook runs the deterministic test suite when Kiro saves timetable logic, shift data or the test file.
