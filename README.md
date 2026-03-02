# 🍕 Teza Food App

A modern food delivery application built with Node.js, Express, and Vanilla JS/CSS.

## 🚀 Deployment to Render

This project is configured for easy deployment to [Render](https://render.com/).

### Steps to Deploy:

1.  **Create a GitHub Repository**: Push this entire project folder to a new repository on your GitHub account.
2.  **Connect to Render**:
    - Log in to [Render](https://dashboard.render.com/).
    - Click **New +** and select **Blueprints**.
    - Connect your GitHub account and select this repository.
    - Render will automatically detect the `render.yaml` file and set up your web service.
3.  **Approve and Deploy**: review the settings and click **Approve**.

### ⚠️ Note on Data Storage

This app currently uses local JSON files (`data/food.json`, `data/users.json`) to store information. On Render's free tier, **any data added while the app is running (like new users or orders) will be lost** when the app restarts or is redeployed.

For permanent storage, consider connecting a cloud database like **MongoDB Atlas** in the future.

## 🛠️ Local Development

1.  Clone the repository.
2.  Run `npm install`.
3.  Run `npm run dev` to start the server.
4.  Open `http://localhost:8080` in your browser.
