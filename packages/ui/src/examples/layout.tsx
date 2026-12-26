"use client";

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "../components/breadcrumb";
import { Button } from "../components/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../components/card";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "../components/collapsible";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "../components/empty";
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemTitle,
} from "../components/item";
import { Progress } from "../components/progress";
import { Separator } from "../components/separator";
import { Skeleton } from "../components/skeleton";
import { Spinner } from "../components/spinner";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../components/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/tabs";

export function NavigationExample() {
  return (
    <div className="grid gap-4">
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>Workspace</BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>Projects</BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>Theme</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="settings">Settings</TabsTrigger>
        </TabsList>
        <TabsContent value="overview">Project overview</TabsContent>
        <TabsContent value="settings">Project settings</TabsContent>
      </Tabs>
      <Collapsible>
        <CollapsibleTrigger render={<Button variant="outline" />}>
          Toggle details
        </CollapsibleTrigger>
        <CollapsibleContent className="p-2">
          Additional information.
        </CollapsibleContent>
      </Collapsible>
    </div>
  );
}

export function LayoutExample() {
  return (
    <div className="grid gap-4">
      <Card>
        <CardHeader>
          <CardTitle>Theme workspace</CardTitle>
          <CardDescription>Shared component registry</CardDescription>
        </CardHeader>
        <CardContent>
          <Item variant="outline">
            <ItemContent>
              <ItemTitle>Design tokens</ItemTitle>
              <ItemDescription>Runtime theme configuration</ItemDescription>
            </ItemContent>
          </Item>
        </CardContent>
      </Card>
      <Separator />
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Consumer</TableHead>
            <TableHead>Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {["X3", "Mosaico", "Jardim"].map((name) => (
            <TableRow key={name}>
              <TableCell>{name}</TableCell>
              <TableCell>Ready</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

export function FeedbackExample() {
  return (
    <div className="grid gap-4">
      <Progress value={65} />
      <div className="flex items-center gap-2">
        <Spinner />
        <span className="text-sm">Loading preview</span>
      </div>
      <div className="grid gap-2">
        <Skeleton className="h-5 w-2/3" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-4/5" />
      </div>
      <Empty>
        <EmptyHeader>
          <EmptyTitle>No releases</EmptyTitle>
          <EmptyDescription>
            Published themes will appear here.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    </div>
  );
}
