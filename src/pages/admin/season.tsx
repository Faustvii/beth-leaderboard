import { eq } from "drizzle-orm";
import { Elysia, t } from "elysia";
import { HeaderHtml } from "../../components/header";
import { LayoutHtml } from "../../components/Layout";
import { NavbarHtml } from "../../components/Navbar";
import { ctx } from "../../context";
import {
  deleteSeason,
  getSeason,
  getSeasons,
} from "../../db/queries/seasonQueries";
import { seasonsTbl } from "../../db/schema/index";
import { ratingSystemTypes } from "../../db/schema/season";
import { redirect } from "../../lib";
import { syncIfLocal } from "../../lib/dbHelpers";
import { ExistingSeasons } from "./components/ExistingSeasons";
import { SeasonModal } from "./components/SeasonModal";

const ratingSystemTypesEnum = t.Enum(
  Object.fromEntries(ratingSystemTypes.map((type) => [type, type])),
);

export const Season = new Elysia({
  prefix: "/season",
})
  .use(ctx)
  .get("/", async ({ html, headers }) => {
    return html(() => seasonPage(headers));
  })
  .get("new", async () => {
    const seasons = await getSeasons();
    return (
      <SeasonModal
        id="new-season-modal"
        closeEvent="closeNewSeasonModal"
        title="New season"
        formId="newSeason"
        amountOfSeasons={seasons.length}
        actionButtons={
          <div class="mt-3 flex justify-end gap-3">
            <button
              type="button"
              class="rounded-lg bg-red-700 p-2"
              _="on click trigger closeNewSeasonModal"
            >
              Cancel
            </button>
            <button
              hx-post="/admin/season"
              hx-indicator=".progress-bar"
              type="submit"
              class="rounded-lg bg-teal-700 p-2"
            >
              Create
            </button>
          </div>
        }
      />
    );
  })
  .get(":id", async ({ params: { id } }) => {
    const seasonToEdit = await getSeason(Number(id));

    if (!seasonToEdit) return;

    return (
      <SeasonModal
        id="edit-season-modal"
        closeEvent="closeEditModal"
        title="Edit season"
        formId={`edit-season-${seasonToEdit.id}-form`}
        season={seasonToEdit}
        actionButtons={
          <div class="mt-3 flex justify-end gap-3">
            <button
              type="button"
              class="rounded-lg bg-red-700 p-2"
              _="on click trigger closeEditModal"
            >
              Cancel
            </button>
            <button
              hx-put="/admin/season"
              type="submit"
              class="rounded-lg bg-teal-700 p-2"
              hx-indicator=".progress-bar"
              _="on click set my.innerText to 'Saving...' then wait for htmx:afterRequest then set my.innerText to 'Save'"
            >
              Save
            </button>
          </div>
        }
      />
    );
  })
  .put(
    "/",
    async ({ set, headers, body, writeDb }) => {
      await writeDb
        .update(seasonsTbl)
        .set({
          name: body.seasonName,
          startAt: new Date(body.seasonStart),
          endAt: new Date(body.seasonEnd),
          ratingSystem: body.ratingSystem,
          ratingEventSystem: body.ratingEventSystem,
          allowOtherRatingSystems: body.allowOtherRatingSystems === "true",
        })
        .where(eq(seasonsTbl.id, Number(body.seasonId)));

      redirect({ headers, set }, `/admin/season`);
    },
    {
      body: t.Object({
        seasonId: t.String(),
        seasonName: t.String({ minLength: 1 }),
        seasonStart: t.String({ minLength: 1 }),
        seasonEnd: t.String({ minLength: 1 }),
        ratingSystem: ratingSystemTypesEnum,
        ratingEventSystem: t.Enum({ none: "none", quest: "quest" }),
        allowOtherRatingSystems: t.Optional(t.String()),
      }),
    },
  )
  .post(
    "/",
    async ({ set, headers, body, writeDb }) => {
      type newSeason = typeof seasonsTbl.$inferInsert;
      const seasonToInsert: newSeason = {
        name: body.seasonName,
        startAt: new Date(body.seasonStart),
        endAt: new Date(body.seasonEnd),
        ratingSystem: body.ratingSystem,
        ratingEventSystem: body.ratingEventSystem,
        allowOtherRatingSystems: body.allowOtherRatingSystems === "true",
      };

      await writeDb.insert(seasonsTbl).values(seasonToInsert);
      await syncIfLocal();

      redirect({ headers, set }, `/admin/season`);
    },
    {
      beforeHandle: ({ body }) => {
        const startDate = new Date(body.seasonStart);
        const endDate = new Date(body.seasonEnd);
        const now = new Date(Date.now());

        if (startDate > endDate) {
          return new Response(
            `<div id="errors" class="text-red-500">Start date must be before end date</div>`,
            {
              status: 400,
            },
          );
        }
        if (startDate < now || endDate < now) {
          return new Response(
            `<div id="errors" class="text-red-500">The new season must in the future</div>`,
            {
              status: 400,
            },
          );
        }
        return;
      },
      body: t.Object({
        seasonName: t.String({ minLength: 1 }),
        seasonStart: t.String({ minLength: 1 }),
        seasonEnd: t.String({ minLength: 1 }),
        ratingSystem: ratingSystemTypesEnum,
        ratingEventSystem: t.Enum({ none: "none", quest: "quest" }),
        allowOtherRatingSystems: t.Optional(t.String()),
      }),
    },
  )

  .delete(":id", async ({ params: { id } }) => {
    await deleteSeason(parseInt(id));
    return page();
  });

async function seasonPage(headers: Record<string, string | null>) {
  return <LayoutHtml headers={headers}>{page()}</LayoutHtml>;
}

async function page() {
  const seasons = await getSeasons();

  return (
    <>
      <NavbarHtml activePage="admin" />
      <div class="flex flex-row items-center justify-between">
        <HeaderHtml title="Seasons" />
        <button
          hx-get="season/new"
          hx-target="#mainContainer"
          hx-swap="afterend"
          class="mr-5 rounded-lg bg-teal-700 p-2 hover:bg-teal-700/85"
          _="on htmx:afterSettle js htmx.process(document.body) end"
        >
          New Season
        </button>
      </div>

      <div class="flex w-full flex-col gap-3">
        <ExistingSeasons seasons={seasons} />
      </div>
    </>
  );
}
