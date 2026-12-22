# People: where this stands

`python cast.py wren mrs-hall` builds both (about 10 s each). Checked in the engine from all sides, standing still: good.
Not checked yet: the two of them walking, and `detective.py` after the changes to `sculpt.py` (rebuild it and compare).

## Next: landlord, clergyman, clergy-wife, jaffers
Sheets are in `sheets/`. Three small additions are needed first:
- `Sheet`: an `align` option. Side views sit 3 to 6 px lower than front views at the head (landlord, clergyman, jaffers), so warp side rows to front rows.
- `sleeves`: a `free` option (how far down the arm stays pressed to the body; landlord about .56) and a `bare` option (forearm ends at the palm's size, no cuff lip).
- `legs`: clamp `t` to 1 above the hip row.

Rows are front-view rows, columns are sheet pixels. Pass `face` half widths by hand: all four have bare ears that the skin finder would swallow.

| | landlord | clergyman | clergy-wife | jaffers |
|---|---|---|---|---|
| height (m), front centre, back centre | 1.78, 263, 1269 | 1.76, 269, 1271 | 1.62, 264, 1274 | 1.80, 266, 1271 |
| eyes row, eye_dx | 69, 18.2 | 73.3, 17.6 | 78, 17.6 | 77.6, 20.2 |
| nose, mouth, chin rows | 86, 102.4, 133 | 94, 112.4, 136.5 | 98, 113.6, 135.5 | 95, 118.5, 143.5 |
| ear rows, column | 66-95, 771 | 71-104, 769 | 76-108, 770 | 73-109, 772 |
| shoulder (dx,row) | 106,196 | 76,182 | 72,190 | 100,196 |
| wrist, fingertips | 193,402 / 196,501 | 168,412 / 188,501 | 162,405 / 184,493 | 196,438 / 202,531 |
| arm columns | 778 780 762 744 | 783 783 770 756 | 778 775 748 733 | 783 779 757 748 |
| heel, toe (dx,col) | 66,828 / 116,683 | 56,817 / 92,690 | 58,795 / 80,689 | 78,822 / 127,678 |
| hem | waistcoat 344-370, apron 652-668 | coat 574-584 | dress 724-745, shawl 263-338 | tunic 472-487, belt 335-366 |

Side to front rows: landlord 16>12, 72.7>69, 95.8>92, 108>102.4, 136.7>132, 203>200. Clergyman 19>14.5, 76>73.3, 103>98.8, 115.7>112.4. Jaffers 15>12.4, 81>77.6, 105>101, 124.5>118.5, 148>143.6. Clergy-wife needs none, but her bun is 7 px higher in the back view.
