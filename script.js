
document.addEventListener("DOMContentLoaded", () => {

    // =====================================
    // RUNWAY ROVER - DASHBOARD CONTROLLER
    // =====================================

    const navButtons = document.querySelectorAll(".nav-item");
    const sections = document.querySelectorAll(".dashboard-section");

    const movementStatus = document.getElementById("movementStatus");
    const controlMessage = document.getElementById("controlMessage");

    const activityLog = document.getElementById("activityLog");

    const emergencyStop = document.getElementById("emergencyStop");
    const emergencyStopSecondary =
        document.getElementById("emergencyStopSecondary");

    const cameraFeed = document.getElementById("cameraFeed");

    const cameraURL = "http://10.224.243.21:81/stream";

    let currentCommand = "STANDBY";


    // =====================================
    // ACTIVITY LOG
    // =====================================

    function addLog(message) {

        if (!activityLog) return;

        const entry = document.createElement("div");
        entry.className = "log-entry";

        const time = new Date().toLocaleTimeString();

        const timestamp = document.createElement("span");
        timestamp.textContent = time;

        entry.appendChild(timestamp);
        entry.appendChild(document.createTextNode(" " + message));

        activityLog.prepend(entry);

        // Keep the latest 20 events
        while (activityLog.children.length > 20) {
            activityLog.removeChild(activityLog.lastElementChild);
        }
    }


    // =====================================
    // SIDEBAR NAVIGATION
    // =====================================

    navButtons.forEach(button => {

        button.addEventListener("click", () => {

            const target = button.dataset.section;

            navButtons.forEach(item => {
                item.classList.remove("active");
            });

            button.classList.add("active");

            sections.forEach(section => {
                section.classList.remove("active-section");
            });

            const selectedSection = document.getElementById(target);

            if (selectedSection) {
                selectedSection.classList.add("active-section");
            }

            const titles = {
                overview: "Mission Overview",
                camera: "Camera Surveillance",
                control: "Rover Control",
                sensors: "Sensor Monitoring",
                system: "System Logs"
            };

            document.querySelector(".topbar h1").textContent =
                titles[target] || "RUNWAY ROVER";

            addLog("Opened " + target + " section.");
        });

    });


    // =====================================
    // MOVEMENT CONTROL INTERFACE
    // =====================================

    function setMovement(command) {

        currentCommand = command.toUpperCase();

        if (movementStatus) {
            movementStatus.textContent = currentCommand;
        }

        if (controlMessage) {
            controlMessage.textContent =
                "Command selected: " + currentCommand +
                ". Motor firmware connection is pending.";
        }

        addLog("Movement command selected: " + currentCommand);
    }


    const directionButtons =
        document.querySelectorAll(".direction-btn");

    directionButtons.forEach(button => {

        button.addEventListener("click", () => {

            const command = button.dataset.command;

            setMovement(command);

        });

    });


    // =====================================
    // EMERGENCY STOP
    // =====================================

    function stopRover() {

        currentCommand = "STOP";

        if (movementStatus) {
            movementStatus.textContent = "STOP";
        }

        if (controlMessage) {
            controlMessage.textContent =
                "STOP selected. Physical motor shutdown is not connected.";
        }

        addLog("STOP selected. Hardware emergency stop is not implemented.");

    }


    if (emergencyStop) {
        emergencyStop.addEventListener("click", stopRover);
    }

    if (emergencyStopSecondary) {
        emergencyStopSecondary.addEventListener("click", stopRover);
    }


    // =====================================
    // CAMERA REFRESH
    // =====================================

    function refreshCamera() {

        if (!cameraFeed) return;

        cameraFeed.src = "about:blank";

        setTimeout(() => {

            cameraFeed.src = cameraURL;

            addLog("Camera stream refresh requested.");

        }, 300);

    }


    // =====================================
    // KEYBOARD CONTROLS
    // =====================================

    document.addEventListener("keydown", event => {

        // Do not intercept keyboard input inside editable fields
        if (
            event.target.tagName === "INPUT" ||
            event.target.tagName === "TEXTAREA"
        ) {
            return;
        }

        const keyCommands = {
            ArrowUp: "forward",
            ArrowDown: "backward",
            ArrowLeft: "left",
            ArrowRight: "right",
            " ": "stop"
        };

        const command = keyCommands[event.key];

        if (command) {

            event.preventDefault();

            setMovement(command);

        }

    });


    // =====================================
    // INITIALIZATION
    // =====================================

    addLog("RUNWAY ROVER dashboard initialized.");

    addLog("ESP32-CAM stream address configured.");

    addLog("Motor integration pending.");

    addLog("Sensor integration pending.");

    console.log("RUNWAY ROVER Dashboard Loaded Successfully.");

});
