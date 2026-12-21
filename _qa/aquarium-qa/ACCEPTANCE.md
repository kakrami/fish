# Aquarium guide | Release checks

The offline guide is the repository's single index.html. Tests run separately and do not change the guide. Use Node.js 24. From the repository root, run the following before publishing.

```sh
npm --prefix _qa install
npm --prefix _qa test
```

The scripts run the supplied app in a simulated DOM and use @napi-rs/canvas to render the embedded artwork. Each script accepts a trusted HTML path as its first argument. They print the artifact SHA-256 and fail on errors. Keep on-device checks separate.

## Animation and focus regressions

- F1–F2. Clearing a submitted query, recalling a recent item and clearing history must never activate Search after typing has ended. When the user is still typing, clearing keeps focus. An older baseline required Search to acquire focus on clear after leaving Groups. The revised assertion keeps focus on Groups to prevent an unwanted mobile keyboard.
- M1. The active fish changes shape while the profile and tray stay still. Tap the tank for a short burst. Swiping must continue to select only one profile. Cancel and interrupt swipes. Check that the selected species remains visible and that only one loop runs.
- M2. Open and close the gear during an idle stroke. The pose must freeze and resume without a size jump. Hide and restore the tab. Enable reduced motion and confirm navigation works with no animation. The fixture allows exactly one pending idle swim callback while a fish is displayed. All transient callbacks still have to settle.
- M3. Render four poses of each species and compare the tail area as a fraction of the body silhouette. Inspect the resulting motion on a narrow and a wide display. Confirm the head stays recognizable through a stroke and glide and that fins stay inside the tank. A changing silhouette alone cannot establish lifelike movement.
- M4. Keep body time fixed and advance the fin stroke alone. Check for a stationary joint, a visible side-fin sweep where layered, and separate dorsal and lower silhouette changes. Inspect an Oscar and a Red Zebra at both ends of the stroke for duplicate fins or gaps.
- M4a. Change pixels inside the extracted fin. The fin texture must change while the reconstructed body stays byte-identical. Clear the fin and verify that no additional fan appears. Inspect the exposed flank of Yellow Lab, Red Zebra, Auratus and Oscar at full extension, and the belly of Zebra Danio and Denison Barb.
- M4b. Sample each species in 32 normal and 32 accelerated poses. Both triangles in every cell must retain positive orientation and between 25% and 165% of their rest area. Track both Angelfish pelvic tips in 120 poses. They must remain separate, move relative to the belly and preserve their projected attachment-to-tip lengths within 5%. Inspect the broad anal fin, both streamers and their attachment during a full stroke.
- M5. Sample 20 seconds for every species. Confirm forward travel during propulsion, coasting after the tail relaxes, braking, a quiet hold, varied timing and continuity during a tap across each change of bout. Compare the compact and wide layouts during both a dart and a glide.

## Acceptance criteria

The product remains a single offline file with a full-screen, scroll-free aquarium, fish profiles, a small gear and a custom catalog. No unrelated navigation, counters or copy. The catalog may scroll internally. Selected fish come first. The rest are available to browse by category before typing.

The following are engineering expectations for the gear flow. Reopening restores the current browsing session. Reloading restores saved fish and the active profile. Treat these as distinct operations.

| Checks | Required behavior |
| --- | --- |
| B1 | Preserve the v16 catalog, artwork, grouped browsing, empty and full collections, custom controls, profile selection, tray navigation, gesture cancellation, storage recovery and fallback. Update inventory fixtures deliberately when the catalog changes. |
| S1–S4 | Natural wording, spacing and spelling variations should lead to the same fish. Enter performs a lookup without changing the collection. |
| G1–G5 | Identify irrelevant groups during search. Back or cancel preserves the query and position. Clearing a filter restores the previous location. A failed scoped query can be broadened without retyping. |
| E1–E4 | A group reached by typing or browsing must support a second edit immediately. Keep the current query, scope, focus and reading position during adds and removals. Only explicit clearing or replacement should discard the query. |
| E5 | Repeated activation of the first result must never remove an unrelated fish. Test the newly displayed target and also repeat at the same physical location. |
| U1–U2 | Recover at least two consecutive edits in reverse order. Closing and immediately reopening the panel must leave the latest edit recoverable. |
| R1–R2 | Recent searches restore their group and matching set. A focused, empty global search shows recent items again after feedback expires. |
| P1–P2 | Reload restores the saved collection and profile. Reopening the panel within a session keeps the active query and category. |

The old suite expected the input to be blank after adding a fish. That prevented consecutive edits within the same query. Baseline cases now clear explicitly when starting a different task. E1, E3 and E4 check that edits preserve the intended state. The baseline also used a build copy. All checks now load the same supplied artifact.

## Direct interaction checks

Run against the same hash. Mark each pass, fail or unverified with the device, OS and browser. A simulation cannot establish physical usability.

| ID | Exercise | Expected observation |
| --- | --- | --- |
| D1 | Open the gear on a small phone, a large phone and desktop. Try 0, 8, 12 and 141 selected. | No page scroll, clipping or clutter. Search and Groups remain immediately accessible. Empty state supports recovery. An obscured aquarium cannot receive taps. |
| D2 | Scroll deep, focus search, type, clear, hide the keyboard, rotate and repeat. Include a short landscape viewport. | No tank scaling, jumping targets or missing controls. Results remain reachable above the keyboard. Focus and reading position survive. |
| D3 | Type Tetras, add two, remove one, then repeat via Groups and a section heading. Switch groups and cancel. | Equivalent scopes, no stale query trapping the user and no unnecessary retyping. Stable controls throughout motion. |
| D4 | Search Oscar and tap the first add position twice quickly. Repeat on removal and during a slow animation. Check the collection after reload. | No unrelated fish changes. Feedback names the correct fish. Undo is accessible. |
| D5 | Test Android Back with keyboard visible, inside Groups, and at the panel root. Repeat with Escape, the close icon and backdrop. | Keyboard dismisses first where applicable. Back returns one level. No accidental exit or write. Explicit close returns focus to the gear. |
| D6 | From a scrolled list use Tab, Shift+Tab and arrows. Try a screen reader, larger text and reduced motion. | Focus stays visible and in the active panel. Actions announce fish and intent. Undo is reachable in time. Hidden layers do not receive focus. |
| D7 | Tap images, names and add/remove controls. Swipe the tray after adding the ninth fish. Test offline and with saving unavailable. | Only deliberate edit controls change the collection. Other hit areas have clear affordances. Every profile remains reachable. Failed persistence is disclosed. |
| D8 | After a scoped lookup, recall it, clear recent searches, close and reload. | Recall restores the same scope. Cleared history stays cleared. Collection remains intact. |

A passing script run alone does not establish phone readiness. Resolve in-scope failures and rerun the affected flow and baseline on the final artifact. Record new reproduction steps here and add an independent test where feasible.

## Catalog and reading update

The Fish button replaces the gear. The first eight entries seed a new tank. Saved IDs and their order take precedence. Selected starts collapsed in a mixed, unfiltered catalog with more than four selected fish. Search and Groups expose matching selected fish.

- Search for Oscar. Open the picture or name, then use Back. Preserve the query and position without adding a fish. Add explicitly, then choose the same name to jump to the saved fish. Ensure the origin line stays identical, including when a scientific alias matches.
- Search South American cichlid. Include Oscar and exclude Flowerhorn and Salvini. Check natural terms, such as bottom feeders and bright yellow.
- Check small landscape phones with the one-row tray. Profile text can scroll within the pane at large type sizes. Confirm arrows, swipe, keyboard focus, the Fish control and the complete bio remain usable.
- Observe at least 16 seconds of idle swimming. The fish holds position in the current. Check for sudden nose movement, width collapse or jumps during a stroke. Check the belly-up posture, midwater Cory, fin beats and orientation. With reduced motion the pose is static. Size is a compressed visual indication, with estimated adult length on the ruler.
- Tap the ruler to switch between centimeters and inches on the main profile and in an unsaved fish preview. Confirm that the marker stays put, the choice survives reload, and the profile has no duplicate size. Drag halfway between species and cancel. The marker, fill and label should return with the fish. Check the expanded range for Redtail Catfish and both label edges on a narrow phone.
- Throttle the file. The first profile can render before other sheets arrive. Fail a single sheet, then all artwork. Verify controls still work in the first case and fallback navigation works in the second.
