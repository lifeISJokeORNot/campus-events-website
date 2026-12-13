# Campus Events Website

An Internet Programming group project. We are building a website where students can find campus events, check the time and location, and save events they want to attend.

We plan to use HTML, CSS, JavaScript and Bootstrap 5. Our example is the [MIT Events Calendar](https://calendar.mit.edu/).

## Group members and pages

| Member | Page | File | First task |
| --- | --- | --- | --- |
| David Mara | Home | `index.html` | Add the homepage heading and a featured event. Set up the shared navbar and styles. |
| Emir Baltaci | Events | `events.html` | Add the Events heading and one sample event card. |
| Bilgesu | Event Details | `event-details.html` | Add the name, date, time and location for one sample event. |
| Mariam Baharia | Saved Events | `saved-events.html` | Add the page heading and a message for when no events are saved. |
| Dennis Anderson | Contact | `contact.html` | Add the page heading and the fields for a contact form. |

Once the pages are added, open `index.html` in a browser to preview the site.

## How we will work

1. Accept the GitHub invitation and clone the repository once.
2. Before starting a new change, switch to `main`, pull the latest changes, and create a branch for your task.
3. Edit your own page. Commit and push your changes from your own computer using a Git email linked to your GitHub account.
4. Open a pull request into `main`. Someone else checks the page, then we merge it.
5. After the merge, switch back to `main` and pull to see the combined work.

For example, Emir can run this in the project folder to start the Events page:

```bash
git switch main
git pull
git switch -c emir-events
```

After creating `events.html` and opening it in the browser to check it:

```bash
git add events.html
git commit -m "Add the first event card"
git push -u origin emir-events
```

Use your own page and branch name for your work. On GitHub, check that your commit is linked to your profile. See [GitHub's commit email guide](https://docs.github.com/en/account-and-profile/concepts/email-addresses) if it isn't.

## First group call

- Have everyone accept the invite and open their own copy of the project.
- Let each person start the page listed above and try making their first commit and push.
- Open one pull request together, check who made the commit, then merge it.
- Have everyone switch to `main` and pull the merged page so they can see how updates arrive.
- Agree on what each person will finish on Sunday and Monday before Tuesday's class.

## Home page

Open `index.html` in a browser while connected to the internet. Bootstrap's CSS link and JavaScript bundle are included in the HTML. The Home page starts with a navbar, an intro, sections for featured and upcoming events, and a footer.

Use the same Bootstrap links on the other pages. For each event, show the title, date, time, and location. The navbar links can be updated as the group pages are added.
