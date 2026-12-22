
console.log("FileHub Auth UI Loaded Successfully");

document.addEventListener("DOMContentLoaded", () => {
    const authSection = document.getElementById("authSection");
    const dashboardSection = document.getElementById("dashboardSection");

    const loginForm = document.getElementById("loginForm");
    const signupForm = document.getElementById("signupForm");

    const loginTab = document.getElementById("loginTab");
    const signupTab = document.getElementById("signupTab");

    function showLogin() {
        authSection.hidden = false;
        dashboardSection.hidden = true;
        loginForm.hidden = false;
        signupForm.hidden = true;
    }

    function showSignup() {
        authSection.hidden = false;
        dashboardSection.hidden = true;
        loginForm.hidden = true;
        signupForm.hidden = false;
    }

    loginTab.addEventListener("click", showLogin);
    signupTab.addEventListener("click", showSignup);

    signupForm.addEventListener("submit", async (e) => {
        e.preventDefault();

        const message = document.getElementById("signupMessage");
        message.textContent = "Creating account...";

        try {
            const response = await fetch("/api/auth/signup", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    name: document.getElementById("signupName").value,
                    email: document.getElementById("signupEmail").value,
                    password: document.getElementById("signupPassword").value
                })
            });

            const data = await response.json();

            if (response.ok) {
                window.location.reload();
            } else {
                message.textContent = data.message || "Signup failed";
            }
        } catch (error) {
            message.textContent = "Server connection failed.";
        }
    });

    loginForm.addEventListener("submit", async (e) => {
        e.preventDefault();

        const message = document.getElementById("loginMessage");
        message.textContent = "Logging in...";

        try {
            const response = await fetch("/api/auth/login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    email: document.getElementById("loginEmail").value,
                    password: document.getElementById("loginPassword").value
                })
            });

            const data = await response.json();

            if (response.ok) {
                window.location.reload();
            } else {
                message.textContent = data.message || "Login failed";
            }
        } catch (error) {
            message.textContent = "Server connection failed.";
        }
    });

    const logoutBtn = document.getElementById("logoutBtn");

    if (logoutBtn) {
        logoutBtn.addEventListener("click", async () => {
            const response = await fetch("/api/auth/logout", {
                method: "POST"
            });

            if (response.ok) {
                window.location.reload();
            }
        });
    }

    fetch("/api/auth/me")
        .then(response => {
            if (response.ok) {
                authSection.hidden = true;
                dashboardSection.hidden = false;
            } else {
                showLogin();
            }
        })
        .catch(showLogin);
});
