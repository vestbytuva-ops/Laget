# Handmade & Seasonal Products Store

This is a small e-commerce website for handmade and seasonal products. It features a product gallery, categories, an admin panel for adding/editing/deleting products, and a responsive layout. Products are stored in **Firebase Firestore**, and images can be uploaded via base64 encoding (with optional Firebase Storage integration).
Made by the same people who made **HelseFactor** and **ORRO Bikes** - Tuvarakan and Dino
#noai #neveruseai #code #pro
## Features

* Display products by category (season, accessories, interior, flowers)
* Product modal with details and stock status
* Filter tabs and smooth scrolling navigation
* Admin panel (Ctrl + Shift + A) to add, edit, or delete products
* Responsive design for mobile and desktop
* Stock indicators: "In Stock", "Low Stock", "Out of Stock"
* Optional Firebase integration for dynamic data storage

## Technologies Used

* HTML5, CSS3, JavaScript (ES6+)
* Firebase Firestore for product storage
* Firebase Hosting (optional)
* IntersectionObserver API for scroll animations

## Project Structure

```
/index.html          # Main HTML page
/styles.css          # Styles for the site
/script.js           # Main JavaScript logic
/firebase.js         # Firebase configuration and Firestore functions
/images/             # Local placeholder images
```

## Setup Instructions

1. Clone the repository:

```bash
git clone https://github.com/YOUR_USERNAME/YOUR_REPO.git
cd YOUR_REPO
```

2. Install Firebase CLI:

```bash
npm install -g firebase-tools
```

3. Login to Firebase:

```bash
firebase login
```

4. Initialize Firebase in the project:

```bash
firebase init
```

* Choose Hosting and Firestore
* Use an existing project in Firebase console
* Configure default files (e.g., `index.html`)

5. Update `firebase.js` with your Firebase config.

6. Deploy the website:

```bash
firebase deploy
```

## Usage

* Open the website in your browser to browse products.
* Use the **admin panel** (Ctrl + Shift + A) to manage products.
* Products added/edited/deleted in the admin panel will automatically update Firestore (if configured).

## Notes

* Images can be uploaded as Base64 or stored in Firebase Storage.
* Ensure Firestore security rules are configured to allow read/write for your admin operations.
* Placeholder products are included for testing before Firebase integration.

## License

MIT License

---
