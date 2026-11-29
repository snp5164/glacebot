import { registerChatInputCommand } from "~/SlashCommands";
import { CommandStringOption } from "~components";
import { db } from "~/db";
import { toInlineCode } from "~/util/text";

const MAX_LENGTH = 128;

export async function getUserInstruction(userId: string) {
    return (
        await db
            .selectFrom("instructions")
            .select("instruction")
            .where("userId", "=", userId)
            .executeTakeFirst()
    )?.instruction ?? "";
}

// registerChatInputCommand({
//     name: "instruction",
//     description: "Set/remove a custom instruction for AI commands.",
//     usage: "[instruction]",
//     rawContent: true,
//     async execute({ msg, reply }, text) {
//         text = text.trim();

//         if (!text) {
//             const { numDeletedRows } = await db
//                 .deleteFrom("instructions")
//                 .where("userId", "=", msg.author.id)
//                 .executeTakeFirst();
//             const didDelete = numDeletedRows > 0;
//             if (didDelete) {
//                 return reply("Instruction removed.");
//             } else {
//                 return reply("No instruction to remove.");
//             }
//         } else {
//             if (text.length > MAX_LENGTH) {
//                 return reply(
//                     "Instruction is too long, maximum is 128 characters.",
//                 );
//             }

//             await db
//                 .insertInto("instructions")
//                 .values({
//                     userId: msg.author.id,
//                     instruction: text,
//                 })
//                 .onConflict((oc) =>
//                     oc.column("userId").doUpdateSet({ instruction: text }),
//                 )
//                 .execute();

//             return reply(`Added instruction:\n${toInlineCode(text)}`);
//         }
//     },
// });

registerChatInputCommand({
    name: "instruction",
    description: "Handle custom user instructions for AI commands",
    options: <>
        <CommandStringOption name="instruction" description="The custom instruction" maxLength={128} />
    </>
}, {
    async handle(interaction) {
        let instruction = interaction.data.options.getString("instruction");

        if (!instruction) {
            const { numDeletedRows } = await db
                .deleteFrom("instructions")
                .where("userId", "=", interaction.user.id)
                .executeTakeFirst();
            const didDelete = numDeletedRows > 0;
            if (didDelete) {
                return interaction.reply("Instruction removed.");
            } else {
                return interaction.reply("No instruction to remove.");
            }
        } else {
            instruction = instruction.trim();
            if (instruction.length > MAX_LENGTH) {
                return interaction.reply(
                    "Instruction is too long, maximum is 128 characters.",
                );
            }

            await db
                .insertInto("instructions")
                .values({
                    userId: interaction.user.id,
                    instruction: instruction,
                })
                .onConflict((oc) =>
                    oc.column("userId").doUpdateSet({ instruction: instruction }),
                )
                .execute();

            return interaction.reply(`Added instruction:\n${toInlineCode(instruction)}`);
        }
    },
})
