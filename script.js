
document.addEventListener("DOMContentLoaded", () => {

    // =====================================
    // RUNWAY ROVER - HARDWARE INTEGRATION
    // =====================================

    const ROVER_BASE = "http://192.168.1.20";
    const CAMERA_BASE = "http://192.168.1.19";

    const CAMERA_URL = CAMERA_BASE + ":81/stream";

    const navButtons = document.querySelectorAll(".nav-item");
    const sections = document.querySelectorAll(".dashboard-section");

    const movementStatus = document.getElementById("movementStatus");
    const controlMessage = document.getElementById("controlMessage");
    const activityLog = document.getElementById("activityLog");

    const emergencyStop = document.getElementById("emergencyStop");
    const emergencyStopSecondary =
        document.getElementById("emergencyStopSecondary");

    const cameraFeed = document.getElementById("cameraFeed");

    let currentCommand = "STOP";
    let currentMode = "manual";
    let holdTimer = null;
    let apiAvailable = false;

    // =====================================
    // ACTIVITY LOG
    // =====================================

    function addLog(message) {
        if (!activityLog) return;

        const entry = document.createElement("div");
        entry.className = "log-entry";

        const timestamp = document.createElement("span");
        timestamp.textContent = new Date().toLocaleTimeString();

        entry.appendChild(timestamp);
        entry.appendChild(document.createTextNode(" " + message));

        activityLog.prepend(entry);

        while (activityLog.children.length > 20) {
            activityLog.removeChild(activityLog.lastElementChild);
        }
    }

    // =====================================
    // ESP32 API COMMUNICATION
    // =====================================

    async function apiRequest(path) {
        const response = await fetch(ROVER_BASE + path, {
            method: "GET",
            cache: "no-store"
        });

        if (!response.ok) {
            throw new Error("HTTP " + response.status);
        }

        return response.json();
    }

    async function sendCommand(command) {
        if (currentMode !== "manual" && command !== "stop") return;

        try {
            await apiRequest(
                "/api/cmd?d=" + encodeURIComponent(command)
            );

            currentCommand = command.toUpperCase();

            if (movementStatus) {
                movementStatus.textContent = currentCommand;
            }

            if (controlMessage) {
                controlMessage.textContent =
                    "Rover command: " + currentCommand;
            }

        } catch (error) {
            if (controlMessage) {
                controlMessage.textContent =
                    "Rover connection failed. Check Wi-Fi.";
            }
            addLog("Command failed: " + error.message);
        }
    }

    // =====================================
    // MANUAL / AUTONOMOUS MODE
    // =====================================

    function createModeControls() {
        if (!controlMessage) return;

        const panel = document.createElement("div");
        panel.id = "roverModeControls";

        panel.style.display = "flex";
        panel.style.flexWrap = "wrap";
        panel.style.gap = "10px";
        panel.style.marginTop = "12px";

        const manualButton = document.createElement("button");
        manualButton.textContent = "MANUAL MODE";

        const autoButton = document.createElement("button");
        autoButton.textContent = "AUTONOMOUS MODE";

        [manualButton, autoButton].forEach(button => {
            button.style.padding = "10px 14px";
            button.style.cursor = "pointer";
            button.style.borderRadius = "6px";
        });

        manualButton.addEventListener("click", () => setMode("manual"));
        autoButton.addEventListener("click", () => setMode("auto"));

        panel.appendChild(manualButton);
        panel.appendChild(autoButton);

        controlMessage.insertAdjacentElement("afterend", panel);
    }

    async function setMode(mode) {
        stopHolding();
        await sendStop();

        try {
            await apiRequest("/api/mode?m=" + mode);

            currentMode = mode;

            if (controlMessage) {
                controlMessage.textContent =
                    mode === "auto"
                    ? "Autonomous mode enabled."
                    : "Manual mode enabled.";
            }

            addLog("Mode changed to " + mode.toUpperCase());

        } catch (error) {
            addLog("Mode change failed: " + error.message);
        }
    }

    // =====================================
    // MOVEMENT CONTROLS
    // =====================================

    const directionButtons =
        document.querySelectorAll(".direction-btn");

    function startHolding(command) {
        if (currentMode !== "manual") return;

        stopHolding();

        sendCommand(command);

        holdTimer = setInterval(() => {
            sendCommand(command);
        }, 250);
    }

    function stopHolding() {
        if (holdTimer !== null) {
            clearInterval(holdTimer);
            holdTimer = null;
        }
    }

    async function sendStop() {
        stopHolding();

        try {
            await apiRequest("/api/cmd?d=stop");
            currentCommand = "STOP";

            if (movementStatus) {
                movementStatus.textContent = "STOP";
            }
        } catch (error) {
            addLog("Stop command failed: " + error.message);
        }
    }

    directionButtons.forEach(button => {
        const command = button.dataset.command;

        if (!command) return;

        button.addEventListener("pointerdown", event => {
            event.preventDefault();

            if (button.setPointerCapture) {
                button.setPointerCapture(event.pointerId);
            }

            startHolding(command);
        });

        button.addEventListener("pointerup", sendStop);
        button.addEventListener("pointercancel", sendStop);
    });

    // =====================================
    // EMERGENCY STOP
    // =====================================

    async function activateEmergencyStop() {
        stopHolding();

        try {
            await apiRequest("/api/estop?set=1");

            currentCommand = "STOP";

            if (movementStatus) {
                movementStatus.textContent = "EMERGENCY STOP";
            }

            if (controlMessage) {
                controlMessage.textContent =
                    "Emergency stop activated!";
            }

            addLog("EMERGENCY STOP ACTIVATED");

        } catch (error) {
            addLog("Emergency stop request failed: " + error.message);
        }
    }

    async function releaseEmergencyStop() {
        try {
            await apiRequest("/api/estop?set=0");

            if (controlMessage) {
                controlMessage.textContent =
                    "Emergency stop released. Rover remains stopped.";
            }

            addLog("Emergency stop released.");

        } catch (error) {
            addLog("Emergency stop reset failed: " + error.message);
        }
    }

    if (emergencyStop) {
        emergencyStop.addEventListener("click", activateEmergencyStop);
    }

    if (emergencyStopSecondary) {
        emergencyStopSecondary.addEventListener(
            "click", activateEmergencyStop
        );
    }

    if (emergencyStop) {
        const resetButton = document.createElement("button");

        resetButton.textContent = "RELEASE EMERGENCY STOP";
        resetButton.style.marginTop = "8px";
        resetButton.style.padding = "9px 12px";
        resetButton.style.cursor = "pointer";

        resetButton.addEventListener("click", releaseEmergencyStop);

        emergencyStop.insertAdjacentElement("afterend", resetButton);
    }

    // =====================================
    // CAMERA STREAM
    // =====================================

    function refreshCamera() {
        if (!cameraFeed) return;

        cameraFeed.src = "about:blank";

        setTimeout(() => {
            cameraFeed.src = CAMERA_URL;
            addLog("Camera stream refreshed.");
        }, 300);
    }

    if (cameraFeed) {
        cameraFeed.src = CAMERA_URL;
        cameraFeed.alt = "RUNWAY ROVER Live Camera";
    }

    // =====================================
    // SENSOR AND ROVER STATUS
    // =====================================

    async function updateStatus() {
        try {
            const data = await apiRequest("/api/status");

            apiAvailable = true;

            const distance = data.distanceCm;
            const obstacle = data.obstacle;
            const mode = data.mode;
            const estop = data.emergencyStop;

            const distanceValue = document.getElementById("distanceValue");
            const sensorDistance = document.getElementById("sensorDistance");
            const obstacleValue = document.getElementById("obstacleValue");

            if (distanceValue) {
                distanceValue.textContent =
                    distance == null ? "--" : distance + " cm";
            }

            if (sensorDistance) {
                sensorDistance.textContent =
                    distance == null ? "--" : distance + " cm";
            }

            if (obstacleValue) {
                obstacleValue.textContent =
                    obstacle ? "OBSTACLE DETECTED" : "CLEAR";
            }

            const controllerStatus =
                document.getElementById("controllerStatus");

            if (controllerStatus) {
                controllerStatus.textContent = "ONLINE";
            }

            const motorStatus = document.getElementById("motorStatus");

            if (motorStatus) {
                motorStatus.textContent =
                    estop ? "EMERGENCY STOP" :
                    obstacle && mode === "auto" ? "STOPPED - OBSTACLE" :
                    data.command || "READY";
            }

            const sensorStatus = document.getElementById("sensorStatus");

            if (sensorStatus) {
                sensorStatus.textContent =
                    distance == null ? "NO READING" : "ONLINE";
            }

            if (mode) currentMode = mode;

            if (estop && movementStatus) {
                movementStatus.textContent = "EMERGENCY STOP";
            }

        } catch (error) {
            apiAvailable = false;

            const controllerStatus =
                document.getElementById("controllerStatus");

            if (controllerStatus) {
                controllerStatus.textContent = "OFFLINE";
            }
        }
    }

    // =====================================
    // KEYBOARD CONTROLS
    // =====================================

    const keyCommands = {
        ArrowUp: "forward",
        ArrowDown: "backward",
        ArrowLeft: "left",
        ArrowRight: "right",
        w: "forward",
        s: "backward",
        a: "left",
        d: "right"
    };

    document.addEventListener("keydown", event => {
        if (
            event.target.tagName === "INPUT" ||
            event.target.tagName === "TEXTAREA"
        ) return;

        const command = keyCommands[event.key];

        if (command && !event.repeat) {
            event.preventDefault();
            startHolding(command);
        }

        if (event.code === "Space" && !event.repeat) {
            event.preventDefault();
            sendStop();
        }
    });

    document.addEventListener("keyup", event => {
        if (keyCommands[event.key]) {
            sendStop();
        }
    });

    window.addEventListener("blur", sendStop);

    // =====================================
    // SIDEBAR NAVIGATION
    // =====================================

    navButtons.forEach(button => {
        button.addEventListener("click", () => {
            const target = button.dataset.section;

            navButtons.forEach(item => item.classList.remove("active"));
            button.classList.add("active");

            sections.forEach(section =>
                section.classList.remove("active-section")
            );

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

            const heading = document.querySelector(".topbar h1");

            if (heading) {
                heading.textContent = titles[target] || "RUNWAY ROVER";
            }

            addLog("Opened " + target + " section.");
        });
    });

    // =====================================
    // INITIALIZATION
    // =====================================

    createModeControls();

    updateStatus();
    setInterval(updateStatus, 1000);

    addLog("RUNWAY ROVER dashboard initialized.");
    addLog("ESP32 DevKit: 192.168.1.20");
    addLog("ESP32-CAM: 192.168.1.19");
    addLog("Hardware integration enabled.");

    console.log("RUNWAY ROVER hardware dashboard loaded.");

});
