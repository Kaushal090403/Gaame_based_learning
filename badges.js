function unlockAchievements(score, totalTime, streak) {
    let badges = [];
    if (score === 10) badges.push("🎯 Accuracy Master");
    if (totalTime < 100) badges.push("🏃‍♂️ Speedster");
    if (streak >= 3) badges.push("🔥 Streak Champ");
    localStorage.setItem("badges", JSON.stringify(badges));
}