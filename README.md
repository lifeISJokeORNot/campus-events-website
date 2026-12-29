# Campus Events Website

An AII005 Internet Programming group project. Students can browse campus events, find dates and venues, and save events they plan to attend. We use HTML, CSS, JavaScript and Bootstrap 5. Our reference is the [MIT Events Calendar](https://calendar.mit.edu/).

## Open the site

Double-click [index.html](index.html) in File Explorer to open it in Chrome or Edge. Keep your internet connection on so the Bootstrap CDN and the Contact map can load.

To edit the site in VS Code, open the project folder with **File → Open Folder**. Save your changes and refresh the browser to see them.

## Group members and pages

| Member | Page and file | Responsibilities |
| --- | --- | --- |
| David Mara | [Home](index.html) and [Profile](profile.html) | Home banner, calendar, featured events, Surprise Me, profile and logo |
| Emir Baltaci | [Events](events.html) | Event listings and photos, search, sorting and filters |
| Bilgesu | [Event Details](event-details.html) and [About Us](about.html) | Event information, Back navigation and the illustrated team page |
| Mariam Baharia | [Saved Events](saved-events.html) | Attendance plans, calendar reminders and green saved dates |
| Dennis Anderson | [Contact](contact.html) and [Sign Up](signup.html) | Contact form, country-code picker, FAQ, campus map and profile sign-up |

All five team members contributed to the shared website design.

## Shared files

- `assets/site.css` contains the shared layout, colors, and fonts.
- `assets/site.js` contains the JavaScript used across the pages.
- `assets/events-data.js` contains the 21 event listings. Changes there update the events list, calendar, and details.
- `images/` contains the GO ticket logo, event photos and home banner. [Pexels license](https://www.pexels.com/license/), [home banner photo by Aayush Khator on Unsplash](https://unsplash.com/photos/a-group-of-people-at-an-outdoor-event--xhsr9EuVCU)

Sign Up creates a profile in the browser and opens the Profile page. The login form uses the same browser storage and discards the sample password. Saved events and attendance plans stay in the browser. Use **Download reminder** on a saved event to import a reminder into your calendar app. The Contact form prepares a text message that you send from your messaging app.

## Work on dev

Accept the GitHub invitation before your first clone.

```bash
git clone --branch dev https://github.com/lifeISJokeORNot/campus-events-website.git
cd campus-events-website
```

1. In an existing checkout, run `git status`. Review any local edits before pulling.
2. From a clean checkout, run `git switch dev` and `git pull --ff-only`.
3. Edit your assigned page, test it in the browser, and coordinate any edits to shared files.
4. Stage only the files for your change and commit using a Git email linked to your GitHub account. Pull and push to `dev`.

For example, to update the Events page, run these commands after reviewing your edits.

```bash
git add events.html
git commit -m "Update the Events page"
git pull --rebase origin dev
git push origin dev
```

If Git reports a conflict, resolve it with the teammate who worked on that file. After everyone reviews the combined site on `dev`, open a pull request into `main`.
