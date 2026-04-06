# LAGET

This is a small e-commerce website for handmade and seasonal products. It features a product gallery, categories, an admin panel for adding/editing/deleting products, and a responsive layout. Products are stored in **Firebase Firestore**, and images can be uploaded via base64 encoding (with optional Firebase Storage integration).
Made by the same people who made **HelseFactor** and **ORRO Bikes** - Tuvarakan and Dino

>[!NOTE]
>The **backend** has been devoloped by **Tuvarakan** and the **frontend** has been devoloped by **Dino**.

## Features

* Display products by category (season, accessories, interior, flowers)
* Product modal with details and stock status
* Admin panel -> with the help of the JavaScript manipulation we have a EventListener which shows the admin in the navigation bar when the shortcut (Ctrl + Shift + A) has been listened, since these types of shortcuts don't usually work on devices such as on a mobile we came with the conclusion to add a EventListener which listens if the **LAGET** logo has been clicked 5 times.
* Our responsive design works both on mobile and dekstop
* Stock indicators: "In Stock", "Low Stock", "Out of Stock"
* Firebase integration for dynamic data storage

## Technologies Used

* HTML5, CSS3, JavaScript (Vanilla)
* Firebase Firestore for product storage
* Netlify ~~for hosting~~ -> due to credit reasons Netlify is no longer used in this project, however when the team's credit resets the website will be live on https://laget.netlify.app
* Cloudfare for hosting

# Sources Used

## Resources

- [YouTube Tutorial](https://youtu.be/_LExTzOhe7s?si=b8PRcuS_Ng7IkxJ)
- [CodePen (Trending)](https://codepen.io/trending)
- [TailAdmin](https://tailadmin.com)
- [GitHub Docs](https://docs.github.com/en/get-started/writing-on-github/getting-started-with-writing-and-formatting-on-github/basic-writing-and-formatting-syntax)

## Documentation & Tools

- **Firebase** — Firestore, Auth, Hosting
- **MDN Web Docs** — HTML, CSS, JavaScript reference
- **EmailJS** — Send emails without a backend
- **Google Fonts** — Josefin Sans, Nunito
- **Unsplash** — Free images
  > Used only for testing product features. Final images are from Ås VGS webpage.
- **JavaScript.info** — Debugging and learning
- **Google Maps Embed API** — Map in footer
- **Coolors** — Color generator
- **Figma** — UI design and prototyping
- **Dribbble** — Design inspiration
- **Refactoring UI** — UI improvement principles
- **Chatbase** - AI assistent (50 free credits per month)

> [!NOTE]  
> For demonstration purposes visit our website published with the help of Cloudfare: https://lagetnettside.vestby-tuva.workers.dev
> For EmailJS the gmail laget.noreply@gmail.com has been made, this gmail is capable of sending 200 mails each month due to a free-plan with 200 credits per month.

> [!WARNING]
> Deployment on Netlify does not work, the cause for this problem is due to running out of credits.
