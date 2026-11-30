import { db } from "~/db";
import { registerChatInputCommand } from "~/SlashCommands";
import { CommandStringOption } from "~components";

const MAX_LENGTH = 512;

export async function getUserInstruction(userId: string) {
    return (
        await db
            .selectFrom("instructions")
            .select("instruction")
            .where("userId", "=", userId)
            .executeTakeFirst()
    )?.instruction ?? "";
}

registerChatInputCommand({
    name: "instruction",
    description: "Custom AI instructions. Run without arguments to delete an instruction.",
    options: <>
        <CommandStringOption name="instruction" description="The custom instruction" maxLength={MAX_LENGTH} />
    </>
}, {
    async handle(interaction) {
        const instruction = interaction.data.options.getString("instruction")?.trim();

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

            return interaction.reply("Added instruction.");
        }
    },
})
