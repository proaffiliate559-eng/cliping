import type { MenuItem } from "@/lib/menu";
import { isVeg } from "@/lib/menu";
import { inr } from "@/lib/site";
import { AddButton } from "./add-button";
import { FoodImage } from "./food-art";
import { TagChip, VegMark } from "./ui";

/** Figma "Card/Menu Item": photo, veg/non-veg marker, tag, name, description, price, add-to-cart. */
export function MenuCard({ item, name, description }: { item: MenuItem; name?: string; description?: string }) {
  return (
    <article id={item.id} className="group flex h-full scroll-mt-48 flex-col overflow-hidden rounded-[24px] bg-white shadow-soft md:scroll-mt-56">
      <div className="relative h-[220px] shrink-0 overflow-hidden">
        <div className="h-full w-full transition duration-500 group-hover:scale-105"><FoodImage item={item} /></div>
      </div>
      <div className="flex flex-1 flex-col gap-2.5 px-5 pb-5 pt-[18px]">
        <div className="flex items-center gap-2">
          <VegMark veg={isVeg(item)} />
          {item.tags?.map((t) => <TagChip key={t} tag={t} />)}
        </div>
        <h3 className="text-xl font-bold">{name ?? item.name}</h3>
        <p className="flex-1 text-sm leading-normal text-muted">{description ?? item.description}</p>
        <div className="flex items-center justify-between pt-1.5">
          <span className="text-[22px] font-extrabold">{inr(item.price)}</span>
          <AddButton id={item.id} name={item.name} />
        </div>
      </div>
    </article>
  );
}
