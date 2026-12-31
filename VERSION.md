# School Meal System – versions

When you deploy a new version, update `APP_VERSION` and `APP_DEPLOYED` in `index.html`
and add a row here. The footer of the website shows the version that is live.

| Version | Commit | Changes |
|---|---|---|
| **v1** | `5339910` | Simple search page + School Meal logo, data read live from Google Sheet via Apps Script |
| **v2** | `94767f0` | New look matching the Dismissal Card theme (navy hero, cards, year buttons, summary) |
| **v3** | `b1548c0` | Website in English + system version shown in the footer |
| **v4** | `ca54cf2` | Phone: search box moves to the top so results are not behind the keyboard. Student page shows this month's status instead of the subscribed/not subscribed counts |
| **v5** | `44ac3f6` | Only the current year is shown (year buttons removed) |
| **v6** | `9f21a3d` | Spelling-tolerant search in Apps Script (e.g. "Zhareeff" finds "Zhariff"). Needs Code.gs redeployed as a new version |
| **v7** | `5b75a5c` | "Part of One Stop Center" card linking to the Sekolah Tinta One Stop Center |
| **v8** | `e94ba92` | One Stop Center link now goes to https://onestopcenter.sekolahtinta.my |
| **v9** | (commit after v8) | Always shows the newest "MEAL SUBSCRIBER <year>" tab (e.g. 2027 as soon as the tab exists). For a future year the top card shows January |

## Roll back to an older version

```
git checkout 94767f0 -- index.html      # back to v2
git commit -m "Roll back to v2" && git push
```
