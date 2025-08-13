// Tambahkan kode ini di bagian atas file index.js untuk menjaga bot tetap online
const http = require("http");
const server = http.createServer((req, res) => {
    res.writeHead(200);
    res.end("Bot is alive!");
});
server.listen(3000);

const { Client, GatewayIntentBits } = require("discord.js");
const OpenAI = require("openai");

// Inisialisasi DeepSeek dengan API Key dan URL
const deepseek = new OpenAI({
    apiKey: process.env.DEEPSEEK_API_KEY,
    baseURL: "https://api.deepseek.com/v1",
});

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildVoiceStates,
    ],
});

const prefix = "!timer";
const kickPrefix = "!kicktimer";
const aiPrefix = "!ai";

// Database manual untuk informasi terbaru
const latestInfo = {
    "presiden indonesia 2025":
        "Hingga saat ini, presiden terpilih adalah Prabowo Subianto, yang akan mulai menjabat pada 20 Oktober 2024.",
    "piala dunia 2026":
        "Piala Dunia FIFA 2026 akan diselenggarakan di tiga negara: Amerika Serikat, Meksiko, dan Kanada.",
};

client.on("ready", () => {
    console.log(`Logged in as ${client.user.tag}!`);
});

client.on("messageCreate", async (message) => {
    if (message.author.bot) return;

    if (message.content.startsWith(prefix)) {
        const args = message.content.slice(prefix.length).trim().split(/ +/);
        const timeInMinutes = parseInt(args[0]);

        if (isNaN(timeInMinutes) || timeInMinutes <= 0) {
            return message.reply("Format yang benar: `!timer [menit]`");
        }

        const timeInMilliseconds = timeInMinutes * 60 * 1000;
        message.channel.send(`Timer untuk ${timeInMinutes} menit dimulai!`);

        setTimeout(() => {
            message.channel.send(
                `⏰ @here Timer ${timeInMinutes} menit sudah selesai!`,
            );
        }, timeInMilliseconds);
    } else if (message.content.startsWith(kickPrefix)) {
        if (!message.member.permissions.has("KICK_MEMBERS")) {
            return message.reply(
                "Kamu tidak punya izin untuk menggunakan perintah ini.",
            );
        }

        const args = message.content
            .slice(kickPrefix.length)
            .trim()
            .split(/ +/);
        const timeInMinutes = parseInt(args[0]);
        const userToKick = message.mentions.members.first();

        if (isNaN(timeInMinutes) || timeInMinutes <= 0) {
            return message.reply(
                "Format yang benar: `!kicktimer [menit] [user]`",
            );
        }

        if (!userToKick) {
            return message.reply("Kamu harus mention user yang ingin di-kick.");
        }

        const voiceChannel = userToKick.voice.channel;
        if (!voiceChannel) {
            return message.reply(
                `${userToKick.displayName} tidak ada di voice channel manapun.`,
            );
        }

        message.channel.send(
            `Timer kick untuk ${userToKick.displayName} selama ${timeInMinutes} menit dimulai!`,
        );

        const timeInMilliseconds = timeInMinutes * 60 * 1000;

        setTimeout(() => {
            if (userToKick.voice.channel) {
                userToKick.voice
                    .disconnect()
                    .then(() =>
                        message.channel.send(
                            `👋 ${userToKick.displayName} sudah di-kick dari voice channel setelah ${timeInMinutes} menit.`,
                        ),
                    )
                    .catch((err) => {
                        console.error(err);
                        message.channel.send(
                            `Gagal meng-kick ${userToKick.displayName}. Mungkin bot tidak memiliki izin.`,
                        );
                    });
            } else {
                message.channel.send(
                    `${userToKick.displayName} sudah tidak ada di voice channel.`,
                );
            }
        }, timeInMilliseconds);
    } else if (message.content.startsWith(aiPrefix)) {
        const prompt = message.content
            .slice(aiPrefix.length)
            .trim()
            .toLowerCase();

        if (latestInfo[prompt]) {
            return message.reply(latestInfo[prompt]);
        }

        if (!prompt) {
            return message.reply(
                "Halo! Ketik `!ai [pertanyaanmu]` untuk bertanya pada saya.",
            );
        }

        try {
            const completion = await deepseek.chat.completions.create({
                model: "deepseek-chat",
                messages: [{ role: "user", content: prompt }],
            });

            message.reply(completion.choices[0].message.content);
        } catch (error) {
            console.error(error);
            message.reply(
                "Maaf, saya sedang tidak bisa menjawab. Silakan coba lagi nanti.",
            );
        }
    } else if (message.mentions.has(client.user)) {
        message.reply(
            "Halo, ada yang bisa saya bantu? Pakai command `!timer`, `!kicktimer`, dan `!ai`.",
        );
    }
});

client.login(process.env.TOKEN);
