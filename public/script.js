async function fetchAQI() {
  const lat = document.getElementById("lat").value;
  const lon = document.getElementById("lon").value;

  // Outdoor factors
  const outDust = document.getElementById("out-dust").value;
  const outSmoke = document.getElementById("out-smoke").value;
  const outPeople = document.getElementById("out-people").value;
  const outWeather = document.getElementById("out-weather").value;
  const outIndustry = document.getElementById("out-industry").value;

  // Indoor factors
  const windows = document.getElementById("windows").value;
  const purifier = document.getElementById("purifier").value;
  const inDust = document.getElementById("in-dust").value;
  const inSmoke = document.getElementById("in-smoke").value;
  const ventilation = document.getElementById("ventilation").value;
  const roomSize = document.getElementById("room-size").value;

  if (!lat || !lon) {
    alert("Please enter both latitude and longitude!");
    return;
  }

  try {
    const response = await fetch(`/api/aqi?lat=${lat}&lon=${lon}`);
    const data = await response.json();

    if (data.error) {
      document.getElementById("outdoor-aqi").innerText = "Error fetching outdoor AQI.";
      return;
    }

    // Base AQI from API (using PM2.5 as main indicator)
    let basePM25 = data.list[0].components.pm2_5;
    let baseAQIScale = data.list[0].main.aqi;

    // Adjust outdoor AQI
    let outdoorAQI = basePM25;
    if (outDust === "high") outdoorAQI += 15;
    if (outSmoke === "high") outdoorAQI += 20;
    if (outPeople === "high") outdoorAQI += 5;
    if (outWeather === "rainy") outdoorAQI -= 10;
    if (outWeather === "windy") outdoorAQI -= 5;
    if (outIndustry === "yes") outdoorAQI += 25;

    outdoorAQI = Math.max(0, outdoorAQI);

    // Convert outdoor AQI number to scale/category
    const outdoorScale = getAQIScale(outdoorAQI);
    const outdoorCategory = getAQIStatus(outdoorScale);

    document.getElementById("outdoor-aqi").innerText =
      `AQI: ${Math.round(outdoorAQI)} (Scale ${outdoorScale}, ${outdoorCategory})`;

    // Indoor AQI estimation
    let indoorAQI = outdoorAQI;

    if (windows === "yes") indoorAQI = (indoorAQI * 0.9 + outdoorAQI * 0.1);
    if (purifier === "yes") indoorAQI -= 20;
    if (inDust === "high") indoorAQI += 15;
    if (inSmoke === "high") indoorAQI += 20;
    if (ventilation === "on") indoorAQI -= 10;
    if (roomSize === "small") indoorAQI += 5;

    indoorAQI = Math.max(0, indoorAQI);

    const indoorScale = getAQIScale(indoorAQI);
    const indoorCategory = getAQIStatus(indoorScale);

    document.getElementById("indoor-aqi").innerText =
      `AQI: ${Math.round(indoorAQI)} (Scale ${indoorScale}, ${indoorCategory})`;

    // Suggestion
    let suggestion = "";
    if (outdoorScale >= 4 && indoorScale <= 2) {
      suggestion = "Better to stay indoors.";
    } else if (outdoorScale <= 2 && indoorScale >= 4) {
      suggestion = "Open windows for fresher air.";
    } else if (indoorAQI > outdoorAQI) {
      suggestion = "Indoor air is worse, improve ventilation.";
    } else if (outdoorAQI > indoorAQI) {
      suggestion = "Outdoor air is worse, stay inside if possible.";
    } else {
      suggestion = "Air quality is balanced between indoors and outdoors.";
    }

    document.getElementById("suggestion").innerText = suggestion;

  } catch (error) {
    console.error("Error fetching AQI:", error);
    document.getElementById("outdoor-aqi").innerText = "Error fetching AQI.";
  }
}

// Helper: convert AQI number to 1–5 scale
function getAQIScale(aqi) {
  if (aqi <= 50) return 1;
  if (aqi <= 100) return 2;
  if (aqi <= 150) return 3;
  if (aqi <= 200) return 4;
  return 5;
}

// Helper: AQI category
function getAQIStatus(scale) {
  switch (scale) {
    case 1: return "Good";
    case 2: return "Fair";
    case 3: return "Moderate";
    case 4: return "Poor";
    case 5: return "Very Poor";
    default: return "Unknown";
  }
}
