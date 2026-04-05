# Feature Specification: Borrower Book Limit Enforcement

**Feature Branch**: `002-borrow-limit`  
**Created**: 2026-04-02  
**Status**: Draft  
**Input**: User description: "user can not borrow more than 3 books"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Block Borrow When Limit Reached (Priority: P1)

A borrower who already has 3 active borrowed books attempts to borrow a 4th book. The system prevents the action and clearly communicates why the borrow was denied.

**Why this priority**: This is the core constraint. Without enforcement, borrowers can bypass the policy entirely. All other stories depend on this working correctly.

**Independent Test**: Can be tested by setting up a borrower with 3 active borrows, then attempting to borrow a 4th — the borrow action should be blocked and the borrower notified.

**Acceptance Scenarios**:

1. **Given** a borrower has 3 active borrowed books, **When** they attempt to borrow another book, **Then** the borrow action is rejected and a clear message is shown explaining the 3-book limit.
2. **Given** a borrower has 3 active borrowed books, **When** they view a book's detail, **Then** the "Borrow" button is visually disabled (not just hidden) and indicates the limit is reached.
3. **Given** a borrower has fewer than 3 active borrowed books, **When** they borrow a book, **Then** the action succeeds normally.

---

### User Story 2 - Real-Time Limit Indicator (Priority: P2)

A borrower can always see how many borrows they have used out of their allowed 3, so they can make informed decisions before attempting to borrow.

**Why this priority**: Transparency reduces failed borrow attempts and frustration. A borrower should know their status before clicking "Borrow".

**Independent Test**: Logged-in borrower's dashboard or book list shows a "Borrowed: X/3" counter that accurately reflects their current active borrow count.

**Acceptance Scenarios**:

1. **Given** a borrower is logged in and has 2 active borrows, **When** they view their book catalog or borrowed-books page, **Then** a counter shows "2 of 3 books borrowed".
2. **Given** a borrower returns a book, **When** they view the catalog next, **Then** the counter updates to reflect the reduced count (e.g., "1 of 3 books borrowed").

---

### User Story 3 - Return a Book to Free Up a Slot (Priority: P3)

A borrower at their limit can return a book, after which they are immediately able to borrow again.

**Why this priority**: Completing the borrow lifecycle — without the ability to free up slots, the limit becomes a permanent block for active borrowers.

**Independent Test**: A borrower with 3 active borrows returns one book; the borrow button on a new book becomes enabled and a new borrow succeeds.

**Acceptance Scenarios**:

1. **Given** a borrower has 3 active borrows, **When** they return one book, **Then** their active borrow count drops to 2 and they can borrow another book.
2. **Given** a borrower has 3 active borrows and the "Borrow" button is disabled, **When** they return a book, **Then** the "Borrow" button becomes enabled on the catalog without requiring a page reload.

---

### Edge Cases

- What happens when a borrower has exactly 3 books and returns and re-borrows simultaneously? The system must not allow going above 3 at any point.
- What happens if the borrow count display is stale (e.g., cached data)? The system must re-validate the limit at the moment of the borrow action, not just on page load.
- What if a librarian manually adds a borrow record that exceeds the limit? Librarians bypass the self-service limit UI but the system should still enforce the constraint at the data level.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST prevent a borrower from borrowing more than 3 books concurrently — enforcement must occur at the point of the borrow action, not just in the UI.
- **FR-002**: System MUST display a clear, human-readable error message when a borrower attempts to exceed the 3-book limit, stating the reason and the current borrow count.
- **FR-003**: System MUST visually disable the "Borrow" button for all books when a borrower has reached their 3-book limit.
- **FR-004**: System MUST display the borrower's current active borrow count relative to the limit (e.g., "2 of 3 books borrowed") in a consistently visible location.
- **FR-005**: System MUST re-enable borrowing for a borrower immediately after they return a book and their active count drops below 3.
- **FR-006**: The borrow limit MUST be enforced for all borrowers equally; librarians are exempt from this limit when managing records on behalf of borrowers.

### Key Entities

- **BorrowedBook**: Represents an active loan between a borrower and a book. An "active" borrow is one with no return date recorded. The limit of 3 applies only to active borrows.
- **Borrower**: A registered user with the borrower role. Tracks their total active borrow count against the system limit.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of borrow attempts by borrowers at the 3-book limit are blocked — zero successful 4th borrows occur.
- **SC-002**: Borrowers can see their current borrow count without navigating away from the book catalog — the count is visible within the primary page content.
- **SC-003**: After returning a book, borrowers can successfully borrow a new book within the same session without logging out or refreshing manually.
- **SC-004**: The disabled borrow button state is distinguishable from the enabled state by both visual styling and an accessible label (meets WCAG 2.1 AA contrast and labeling standards).

## Assumptions

- The 3-book limit applies to concurrently **active** borrows only. Returned books do not count toward the limit.
- Librarians are not subject to the borrower limit — they can add/modify borrow records as part of administration.
- The borrow count check is authoritative in the service/store layer, not only in the template/UI.
- "Returning" a book sets a return date on the BorrowedBook record, which removes it from the active borrow count.
- The limit value (3) is a fixed policy constant for this sprint; making it configurable per borrower or globally is out of scope.

## Dependencies

- Existing borrower authentication and session (FR-001 from `specs/1-library-management-system/spec.md`)
- Existing book catalog and borrow flow (FR-004, FR-005 from `specs/1-library-management-system/spec.md`)
- BorrowedBook data model with return-date tracking

## Scope

### In Scope

- Enforcing the 3-book active borrow limit at the action level
- Disabling the Borrow button when the limit is reached
- Showing the borrower's current borrow count (X of 3)
- Re-enabling borrow capability after a return

### Out of Scope

- Configurable borrow limits per user or globally
- Notifications or warnings as the borrower approaches the limit (e.g., at 2/3)
- Overrides or exceptions granted by a librarian for specific borrowers
- Enforcement for librarian-managed bulk operations beyond existing admin controls
