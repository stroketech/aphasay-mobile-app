# 100 communication board changes since #16

These are user-facing changes and regression protections. The numbers identify review items, not an accessibility certification. Compare with the merged board at 1fea3ab.

## Finding words

1. Open every category from a single picker.
2. Recognize each topic by its picture.
3. See the selected topic marked with a check.
4. Hear how many cards each topic contains via its accessible label.
5. Browse all categories together.
6. Browse personal cards separately.
7. Jump to common categories without opening the picker.
8. Reach Emergency through a distinct red shortcut.
9. Switch categories from the bottom of a long list.
10. Return to the top of a long list in one tap.

## Search and orientation

11. Search within the current topic.
12. Broaden a search to all cards without retyping.
13. Search category names as well as message text.
14. Find words in any order.
15. Match text regardless of case or extra spaces.
16. Focus the search field when opened.
17. Clear the query without closing search.
18. Close search and restore the unfiltered list.
19. Read the updated result count alongside the topic name.
20. Recover from no matches with a direct browse-all action.

## Visual access

21. Enlarge card text independently of system font settings.
22. Increase picture size with the large-card option.
23. Reduce the number of columns for large targets.
24. Switch to high-contrast cards with black outlines.
25. Turn off pictograms to read text alone.
26. Reduce shortcuts and hide repeated guidance.
27. Reset presentation and speech settings without affecting personal cards.
28. Limit content width on wide tablets.
29. Use four columns when tablet space and text scale allow.
30. Account for landscape cutouts and bottom safe areas.

## Interaction and assistive technology

31. Increase standard control minimums from 50 to 52 points.
32. Show a focus outline on action buttons.
33. Highlight a focused phrase card.
34. Convey toggle state with visible checkmarks alongside color.
35. Expose pressed state for web toggle controls.
36. Tell screen readers that opening a card is silent.
37. Include favorite status in the card's accessible name.
38. Identify personal cards in accessible names.
39. Include category context in mixed-list card names.
40. Hide the background board from assistive technology while a panel is open.

## Showing a message

41. Replace the small sticky preview with a dedicated message panel.
42. Open a second, larger view for a communication partner.
43. Hide speech, favorite and editing actions in that view.
44. Return from large display to the same card.
45. Return to the original list position after viewing a card.
46. Request native accessibility focus on message and panel headings.
47. Support the accessibility escape gesture on panels.
48. Handle Android modal back requests without leaving the board.
49. Warn that an emergency card cannot call, including when opened from Favorites.
50. Offer a bottom return action after the card controls.

## Conversation repair

51. Ask someone to stop.
52. Express uncertainty without choosing yes or no.
53. Ask for repetition.
54. Ask the speaker to slow down.
55. Request more time.
56. Ask for written words.
57. Replace the misleading navigation arrow for back pain with a bandage.
58. Distinguish family from a place using a family pictogram.
59. Say the emergency number digit by digit in the bundled English recording.
60. Spell out TV in the recording to avoid reading it as one word.

## Favorites and personalization

61. Show the category under favorites.
62. Keep favorites in the order they were added.
63. Move any favorite to the first position without dragging.
64. Offer an explicit removal label in place of the ambiguous Saved control.
65. Confirm addition, removal and reordering in a live status area.
66. Include a new card in Favorites by default when created from that list.
67. Change favorite status directly in the editor.
68. Save favorite status and personal words together.
69. Choose a personal symbol from twelve options.
70. Supply spoken names for symbol choices.

## Editing and data protection

71. Preview the normalized phrase, picture and category before saving.
72. Count remaining characters while typing.
73. Suppress keyboard autocorrection, spelling suggestions and autofill hints on personal words.
74. Collapse repeated spaces and line breaks when saving.
75. Detect duplicate wording in a topic before saving.
76. Show storage capacity errors before submission.
77. Disable unchanged edits.
78. Confirm cancellation when changes would be lost.
79. Offer Keep editing during deletion or discard confirmation.
80. Show the exact saved words being deleted and explain the effect on Favorites.

## Reliability

81. Show that local data is loading.
82. Retry a failed secure read without leaving the board.
83. Show a saving label during writes.
84. Confirm successful saves on the resulting card.
85. Report deletion on return to the board.
86. Check for a stale snapshot before overwriting newer changes.
87. Avoid personal card ID collisions when timestamps repeat.
88. Remove duplicate favorite IDs when reading a board.
89. Reject unsupported stored icon values instead of rendering arbitrary data.
90. Avoid announcing the same save error behind and inside a modal.

## Speech and offline use

91. Play all 51 built-in messages from packaged English audio.
92. Distinguish included audio from a personal card's device voice before playback.
93. Explain possible network use before submitting personal words to device speech.
94. Ask permission for each personal utterance with an explicit silent alternative.
95. Test audio with a neutral greeting from Options.
96. Slow playback from Options or the individual card.
97. Offer Replay after a bundled clip completes.
98. Keep Stop outside the scrolling message while playing.
99. Distinguish an interruption from a playback error and offer a retry.
100. Recover when a recording never loads or a device speech callback never arrives.
