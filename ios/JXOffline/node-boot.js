// Điểm khởi động Node.js trên iOS (nodejs-mobile).
// Chuyển cwd vào thư mục Resources/game trong app bundle rồi chạy chay-game.js.
"use strict";
process.chdir(__dirname);
require("./chay-game.js");
