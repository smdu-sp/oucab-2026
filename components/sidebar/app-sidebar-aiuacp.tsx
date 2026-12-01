import {
  Sidebar,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuItem,
  SidebarRail,
} from "@/components/ui/sidebar";
import { ComponentProps } from "react";
import { NavMainAiuacp } from "./nav-main-aiuacp";
import { NavUserAiuacp } from "./nav-user-aiuacp";
import ToogleSidebarBtn from "./toogle-sidebar";

export function AppSidebarAiuacp({
  props,
}: {
  props?: ComponentProps<typeof Sidebar>;
}) {
  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <ToogleSidebarBtn />
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <NavMainAiuacp />
      <SidebarFooter>
        <NavUserAiuacp />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
